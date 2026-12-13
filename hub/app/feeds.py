"""Read-only feeds for the Today screen: weather (Open-Meteo, no key), calendar (Google secret iCal
links and/or HA calendars), and the budget app's hub endpoint."""
import asyncio
import os
import time
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import httpx

from . import ha, store

TZ = ZoneInfo(os.environ.get("TZ", "America/Chicago"))
_cache: dict = {}

# Paris, TN until a location is set in Settings (or FARM_LAT/FARM_LON in the stack)
DEFAULT_LOC = {"name": "Paris, TN", "lat": 36.302, "lon": -88.3267}


async def cached(key, ttl, fn):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    val = await fn()
    _cache[key] = (time.time(), val)
    return val


def bust(prefix):
    for k in [k for k in _cache if k.startswith(prefix)]:
        _cache.pop(k, None)


# ---------------------------------------------------------------- weather

WMO = {
    0: ("clear", "Clear"), 1: ("clear", "Mostly clear"), 2: ("partly", "Partly cloudy"), 3: ("cloudy", "Cloudy"),
    45: ("fog", "Fog"), 48: ("fog", "Freezing fog"),
    51: ("drizzle", "Light drizzle"), 53: ("drizzle", "Drizzle"), 55: ("drizzle", "Heavy drizzle"),
    56: ("drizzle", "Freezing drizzle"), 57: ("drizzle", "Freezing drizzle"),
    61: ("rain", "Light rain"), 63: ("rain", "Rain"), 65: ("rain", "Heavy rain"),
    66: ("rain", "Freezing rain"), 67: ("rain", "Freezing rain"),
    71: ("snow", "Light snow"), 73: ("snow", "Snow"), 75: ("snow", "Heavy snow"), 77: ("snow", "Snow grains"),
    80: ("rain", "Showers"), 81: ("rain", "Showers"), 82: ("rain", "Heavy showers"),
    85: ("snow", "Snow showers"), 86: ("snow", "Snow showers"),
    95: ("storm", "Thunderstorms"), 96: ("storm", "Storms, hail"), 99: ("storm", "Storms, hail"),
}


def location():
    loc = store.get("location")
    if loc:
        return loc
    if os.environ.get("FARM_LAT") and os.environ.get("FARM_LON"):
        return {"name": "Farm", "lat": float(os.environ["FARM_LAT"]), "lon": float(os.environ["FARM_LON"])}
    return DEFAULT_LOC


async def weather():
    loc = location()

    async def f():
        params = {
            "latitude": loc["lat"], "longitude": loc["lon"], "timezone": str(TZ),
            "temperature_unit": "fahrenheit", "wind_speed_unit": "mph", "precipitation_unit": "inch",
            "current": "temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m",
            "hourly": "temperature_2m,weather_code,precipitation_probability,is_day",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
            "forecast_days": 7,
        }
        async with httpx.AsyncClient(timeout=8) as c:
            r = await c.get(os.environ.get("OPEN_METEO_URL", "https://api.open-meteo.com") + "/v1/forecast", params=params)
            r.raise_for_status()
            j = r.json()
        cur, d, h = j["current"], j["daily"], j["hourly"]
        icon, label = WMO.get(cur["weather_code"], ("cloudy", "—"))
        now = datetime.now(TZ).strftime("%Y-%m-%dT%H:00")
        start = h["time"].index(now) if now in h["time"] else 0
        hourly = [{"time": h["time"][i], "temp": round(h["temperature_2m"][i]),
                   "icon": WMO.get(h["weather_code"][i], ("cloudy",))[0], "day": bool(h["is_day"][i]),
                   "rain": h["precipitation_probability"][i]} for i in range(start, min(start + 12, len(h["time"])))]
        days = [{"date": d["time"][i], "hi": round(d["temperature_2m_max"][i]), "lo": round(d["temperature_2m_min"][i]),
                 "icon": WMO.get(d["weather_code"][i], ("cloudy",))[0], "rain": d["precipitation_probability_max"][i]}
                for i in range(len(d["time"]))]
        return {
            "location": loc["name"], "temp": round(cur["temperature_2m"]), "feels": round(cur["apparent_temperature"]),
            "icon": icon, "label": label, "day": bool(cur["is_day"]), "wind": round(cur["wind_speed_10m"]),
            "humidity": cur["relative_humidity_2m"], "hi": days[0]["hi"], "lo": days[0]["lo"], "rain": days[0]["rain"],
            "sunrise": d["sunrise"][0][-5:], "sunset": d["sunset"][0][-5:], "hourly": hourly, "days": days,
        }
    return await cached(f"weather|{loc['lat']},{loc['lon']}", 600, f)


async def geocode(q):
    async with httpx.AsyncClient(timeout=8) as c:
        r = await c.get("https://geocoding-api.open-meteo.com/v1/search", params={"name": q, "count": 6, "country_code": "US"})
        r.raise_for_status()
    return [{"name": f"{x['name']}, {x.get('admin1', '')}".strip(", "), "lat": x["latitude"], "lon": x["longitude"]}
            for x in r.json().get("results", [])]


# ---------------------------------------------------------------- calendar

def _as_dt(v, all_day):
    if isinstance(v, datetime):
        return (v if v.tzinfo else v.replace(tzinfo=TZ)).astimezone(TZ)
    return datetime(v.year, v.month, v.day, tzinfo=TZ)


async def _ics(cal, start, end):
    import icalendar
    import recurring_ical_events

    async def fetch():
        async with httpx.AsyncClient(timeout=12, follow_redirects=True) as c:
            r = await c.get(cal["url"])
            r.raise_for_status()
            return r.text
    text = await cached(f"ics|{cal['url']}", 600, fetch)
    ical = icalendar.Calendar.from_ical(text)
    out = []
    for ev in recurring_ical_events.of(ical).between(start, end):
        s, e = ev.get("DTSTART").dt, (ev.get("DTEND") or ev.get("DTSTART")).dt
        all_day = not isinstance(s, datetime)
        out.append({"title": str(ev.get("SUMMARY", "Busy")), "start": _as_dt(s, all_day).isoformat(),
                    "end": _as_dt(e, all_day).isoformat(), "all_day": all_day,
                    "where": str(ev.get("LOCATION", "") or ""), "calendar": cal.get("name", ""), "color": cal.get("color", "")})
    return out


async def _ha_cal(cal, start, end):
    evs = await ha.calendar_events(cal["entity_id"], start.isoformat(), end.isoformat())
    out = []
    for ev in evs:
        s, e = ev["start"], ev["end"]
        all_day = "date" in s
        sd = datetime.fromisoformat(s.get("dateTime") or s["date"])
        ed = datetime.fromisoformat(e.get("dateTime") or e["date"])
        out.append({"title": ev.get("summary", "Busy"), "start": _as_dt(sd if not all_day else sd.date(), all_day).isoformat(),
                    "end": _as_dt(ed if not all_day else ed.date(), all_day).isoformat(), "all_day": all_day,
                    "where": ev.get("location") or "", "calendar": cal.get("name", ""), "color": cal.get("color", "")})
    return out


async def calendar(days=7):
    cals = store.get("calendars", []) or []
    if not cals:
        return {"configured": False, "events": []}
    start = datetime.now(TZ).replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=days)

    async def one(cal):
        try:
            if cal.get("url"):
                return await _ics(cal, start, end), None
            return await _ha_cal(cal, start, end), None
        except Exception as e:  # one broken calendar shouldn't blank the rest
            return [], f"{cal.get('name', 'Calendar')}: {e.__class__.__name__}"
    res = await asyncio.gather(*(one(c) for c in cals if c.get("enabled", True)))
    events = [e for evs, _ in res for e in evs]
    now = datetime.now(TZ).isoformat()
    events = [e for e in events if e["end"] > now or e["all_day"]]
    events.sort(key=lambda e: (e["start"][:10], not e["all_day"], e["start"]))
    return {"configured": True, "events": events[:40], "errors": [err for _, err in res if err]}


# ---------------------------------------------------------------- budget module

async def budget():
    url = str(store.conf("budget_url", "BUDGET_URL", "")).rstrip("/")
    tok = store.conf("budget_token", "BUDGET_TOKEN", "")
    public = store.conf("budget_public_url", "BUDGET_PUBLIC_URL", "")
    if not url:
        return {"configured": False}

    async def f():
        hdr = {"Authorization": f"Bearer {tok}"} if tok else {}
        async with httpx.AsyncClient(base_url=url, headers=hdr, timeout=8) as c:
            r = await c.get("/api/hub/today")
            if r.status_code == 404:  # budget older than v1.1.2: read the regular endpoints
                cf = await c.get("/api/cashflow")
                if cf.status_code == 401:
                    return {"configured": True, "error": "Budget needs a password. Update budget to v1.1.2+ and set HUB_TOKEN."}
                cf.raise_for_status()
                j = cf.json()
                bills = [e for e in j.get("upcoming", []) if e.get("type") in ("bill", "subscription")][:6]
                return {"configured": True, "safe_to_spend": j["safe_to_spend"], "per_day": j["per_day"],
                        "days_left": j["days_left"], "spent": j["spent_so_far"], "bills_left": j["bills_left"],
                        "bills": [{"name": b["name"], "date": b["date"], "amount": -b["amount"], "varies": b.get("varies", False)}
                                  for b in bills], "moves": [], "low_point": j.get("low_point")}
            if r.status_code == 401:
                return {"configured": True, "error": "Budget refused the hub token. Check BUDGET_TOKEN matches budget's HUB_TOKEN."}
            r.raise_for_status()
            return {"configured": True, **r.json()}
    out = await cached("budget", 60, f)
    return {**out, "public_url": public}


# ---------------------------------------------------------------- gym app (own container, like budget)

async def gym():
    url = str(store.conf("gym_url", "GYM_URL", "")).rstrip("/")
    tok = store.conf("gym_token", "GYM_TOKEN", "")
    public = str(store.conf("gym_public_url", "GYM_PUBLIC_URL", "")).rstrip("/")
    if not url:
        return {"configured": False}

    async def f():
        hdr = {"Authorization": f"Bearer {tok}"} if tok else {}
        async with httpx.AsyncClient(base_url=url, headers=hdr, timeout=8) as c:
            r = await c.get("/api/hub/today")
            if r.status_code == 401:
                return {"configured": True, "error": "Gym refused the hub token. Set GYM_TOKEN in the stack (it's the gym's HUB_TOKEN too)."}
            r.raise_for_status()
            return {"configured": True, **r.json()}
    out = await cached("gym", 60, f)
    return {**out, "public_url": public}


# ---------------------------------------------------------------- Tri Turf content + work tracker (own container)

def _turf_cfg():
    return (str(store.conf("triturf_url", "TRITURF_URL", "")).rstrip("/"), store.conf("triturf_token", "TRITURF_TOKEN", ""),
            str(store.conf("triturf_public_url", "TRITURF_PUBLIC_URL", "")).rstrip("/"))


async def triturf():
    url, tok, public = _turf_cfg()
    if not url:
        return {"configured": False}

    async def f():
        hdr = {"Authorization": f"Bearer {tok}"} if tok else {}
        async with httpx.AsyncClient(base_url=url, headers=hdr, timeout=8) as c:
            r = await c.get("/api/hub/today")
            if r.status_code == 401:
                return {"configured": True, "error": "Tri Turf refused the hub token. Set TRITURF_TOKEN in the stack (it's Tri Turf's HUB_TOKEN too)."}
            r.raise_for_status()
            return {"configured": True, **r.json()}
    out = await cached("triturf", 60, f)
    return {**out, "public_url": public}


async def triturf_action(action: str, payload: dict):
    url, tok, _ = _turf_cfg()
    if not url:
        raise ValueError("Connect the Tri Turf app in Settings first")
    async with httpx.AsyncClient(base_url=url, headers={"Authorization": f"Bearer {tok}"}, timeout=8) as c:
        r = await c.post(f"/api/hub/actions/{action}", json=payload)
        if r.status_code == 401:
            raise ValueError("Tri Turf refused the hub token")
        if r.status_code >= 400:
            raise ValueError(r.json().get("detail", f"Tri Turf answered {r.status_code}"))
    bust("triturf")
    return r.json()
