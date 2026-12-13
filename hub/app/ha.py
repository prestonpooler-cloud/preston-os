"""Home Assistant adapter. Reads areas and states over the REST API, groups them into rooms,
and only lets the page call a short list of safe services (lights, switches, fans, locks, media, scenes)."""
import json
import time

import httpx

from . import store

TIMEOUT = httpx.Timeout(6.0, connect=3.0)
ROOM_DOMAINS = ("light", "switch", "fan", "lock", "media_player", "scene", "cover", "climate")

# Built-in scenes for any room. A room can override one by having an HA scene in that area
# whose name contains the word (e.g. "Bedroom Warm"), or a script/scene named scene.<area>_<name>.
SCENES = {
    "warm": {"brightness_pct": 75, "color_temp_kelvin": 2700},
    "calm": {"brightness_pct": 30, "color_temp_kelvin": 2200},
    "on": {"brightness_pct": 100, "color_temp_kelvin": 4000},
    "off": None,
}
CT_MODES = {"color_temp", "hs", "xy", "rgb", "rgbw", "rgbww"}

AREAS_TEMPLATE = """{% set ns = namespace(out=[]) %}{% for a in areas() %}{% set ns.out = ns.out + [{'id': a, 'name': area_name(a), 'entities': area_entities(a) | list}] %}{% endfor %}{{ ns.out | tojson }}"""

_cache: dict = {}


def cfg():
    url = str(store.conf("ha_url", "HA_URL")).rstrip("/")
    tok = store.conf("ha_token", "HA_TOKEN")
    return url, tok


def configured() -> bool:
    url, tok = cfg()
    return bool(url and tok)


def _client(url=None, tok=None):
    if not (url and tok):
        url, tok = cfg()
    return httpx.AsyncClient(base_url=url, headers={"Authorization": f"Bearer {tok}"}, timeout=TIMEOUT)


async def _cached(key, ttl, fn):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    val = await fn()
    _cache[key] = (time.time(), val)
    return val


def bust():
    _cache.pop("states", None)


async def ping(url=None, tok=None):
    """Test a URL + token. The page sends what's in the fields, so you can test before saving."""
    async with _client(url, tok) as c:
        r = await c.get("/api/")
        r.raise_for_status()
        cfg_r = await c.get("/api/config")
        return {"ok": True, "message": r.json().get("message"), "location": cfg_r.json().get("location_name"),
                "version": cfg_r.json().get("version")}


async def states():
    async def f():
        async with _client() as c:
            r = await c.get("/api/states")
            r.raise_for_status()
            return {s["entity_id"]: s for s in r.json()}
    return await _cached("states", 2, f)


async def areas():
    async def f():
        async with _client() as c:
            r = await c.post("/api/template", json={"template": AREAS_TEMPLATE})
            r.raise_for_status()
            return json.loads(r.text)
    return await _cached("areas", 300, f)


def _slim(s):
    a = s.get("attributes", {})
    out = {"id": s["entity_id"], "name": a.get("friendly_name") or s["entity_id"], "state": s["state"],
           "domain": s["entity_id"].split(".")[0]}
    if out["domain"] == "light":
        b = a.get("brightness")
        out["brightness"] = round(b / 255 * 100) if b else 0
        out["ct"] = bool(CT_MODES & set(a.get("supported_color_modes") or []))
    if out["domain"] == "climate":
        out.update(current=a.get("current_temperature"), target=a.get("temperature"), mode=s["state"],
                   action=a.get("hvac_action"))
    if out["domain"] == "media_player":
        out.update(title=a.get("media_title"), artist=a.get("media_artist") or a.get("media_album_name"),
                   app=a.get("app_name"), volume=a.get("volume_level"), has_art=bool(a.get("entity_picture")),
                   art_key=a.get("entity_picture", "")[-12:])
    return out


def _short(room_name, name):
    """'Bedroom Lamp' in the Bedroom becomes 'Lamp'."""
    if name.lower().startswith(room_name.lower() + " ") and len(name) > len(room_name) + 1:
        return name[len(room_name) + 1:]
    return name


async def home():
    """Rooms (with lights and scenes), locks, media players and thermostats, shaped for the page."""
    st = await states()
    ars = await areas()
    rooms_cfg = store.get("rooms", {}) or {}
    hidden = set(rooms_cfg.get("hidden", []))
    order = rooms_cfg.get("order", [])
    rooms, seen = [], set()
    for a in ars:
        ents = [st[e] for e in a["entities"] if e in st and e.split(".")[0] in ROOM_DOMAINS]
        for e in ents:
            seen.add(e["entity_id"])
        lights = [_slim(e) for e in ents if e["entity_id"].startswith("light.")]
        switches = [_slim(e) for e in ents if e["entity_id"].split(".")[0] in ("switch", "fan")]
        if not lights and not switches:
            continue
        for d in lights + switches:
            d["short"] = _short(a["name"], d["name"])
        on = [l for l in lights if l["state"] == "on"]
        scenes = [e for e in ents if e["entity_id"].startswith("scene.")]
        rooms.append({
            "id": a["id"], "name": a["name"], "hidden": a["id"] in hidden,
            "lights": lights, "switches": switches,
            "on": len(on), "total": len(lights),
            "brightness": round(sum(l["brightness"] for l in on) / len(on)) if on else 0,
            "ha_scenes": [{"id": s["entity_id"], "name": _short(a["name"], s["attributes"].get("friendly_name", s["entity_id"]))}
                          for s in scenes],
        })
    rooms.sort(key=lambda r: (order.index(r["id"]) if r["id"] in order else 999, r["name"]))
    locks = [_slim(s) for k, s in st.items() if k.startswith("lock.")]
    media = [_slim(s) for k, s in st.items() if k.startswith("media_player.") and s["state"] not in ("unavailable",)]
    climate = [_slim(s) for k, s in st.items() if k.startswith("climate.") and s["state"] != "unavailable"]
    pref = store.get("media_player")
    rank = {"playing": 0, "paused": 1, "on": 2, "idle": 3}
    media.sort(key=lambda m: (m["id"] != pref, rank.get(m["state"], 9), m["name"]))
    return {"rooms": rooms, "locks": locks, "media": media, "climate": climate}


async def call(domain, service, data):
    async with _client() as c:
        r = await c.post(f"/api/services/{domain}/{service}", json=data)
        r.raise_for_status()
    bust()


def _scene_override(room, scene):
    for s in room["ha_scenes"]:
        if scene in s["name"].lower() or s["id"].endswith(f"_{scene}"):
            return s["id"]
    return None


async def room_scene(area_id, scene, brightness=None):
    data = await home()
    room = next((r for r in data["rooms"] if r["id"] == area_id), None)
    if not room:
        raise KeyError(area_id)
    if scene == "brightness":
        ids = [l["id"] for l in room["lights"]]
        if ids:
            await call("light", "turn_on", {"entity_id": ids, "brightness_pct": max(1, min(100, int(brightness)))})
        return
    if scene == "resume":  # plain turn_on: lights come back how they were last
        ids = [l["id"] for l in room["lights"]] or [s["id"] for s in room["switches"]]
        if ids:
            await call("homeassistant", "turn_on", {"entity_id": ids})
        return
    if scene not in SCENES:
        raise KeyError(scene)
    if (sid := _scene_override(room, scene)):
        return await call("scene", "turn_on", {"entity_id": sid})
    ids = [l["id"] for l in room["lights"]]
    if not ids:  # a room with only switches: on/off toggles them all
        sw = [s["id"] for s in room["switches"]]
        if sw:
            await call("homeassistant", "turn_off" if scene == "off" else "turn_on", {"entity_id": sw})
        return
    if scene == "off":
        return await call("light", "turn_off", {"entity_id": ids})
    ct = [l["id"] for l in room["lights"] if l.get("ct")]
    dim = [l["id"] for l in room["lights"] if not l.get("ct")]
    if ct:
        await call("light", "turn_on", {"entity_id": ct, **SCENES[scene]})
    if dim:
        await call("light", "turn_on", {"entity_id": dim, "brightness_pct": SCENES[scene]["brightness_pct"]})


# entity actions the page may call, by domain
ACTIONS = {
    "light": {"toggle", "turn_on", "turn_off"},
    "switch": {"toggle", "turn_on", "turn_off"},
    "fan": {"toggle", "turn_on", "turn_off"},
    "lock": {"lock", "unlock"},
    "scene": {"turn_on"},
    "media_player": {"media_play_pause", "media_next_track", "media_previous_track", "volume_set", "turn_on", "turn_off"},
    "climate": {"set_temperature"},
}


async def entity_action(entity_id, action, extra):
    domain = entity_id.split(".")[0]
    if action not in ACTIONS.get(domain, ()):
        raise PermissionError(f"{domain}.{action} not allowed")
    data = {"entity_id": entity_id}
    if action == "volume_set":
        data["volume_level"] = max(0.0, min(1.0, float(extra.get("volume_level", 0.3))))
    if action == "turn_on" and domain == "light" and "brightness_pct" in extra:
        data["brightness_pct"] = max(1, min(100, int(extra["brightness_pct"])))
    if action == "set_temperature":
        data["temperature"] = float(extra["temperature"])
    await call(domain, action, data)


async def art(entity_id):
    st = await states()
    s = st.get(entity_id)
    pic = s and s["attributes"].get("entity_picture")
    if not pic:
        return None
    url, _ = cfg()
    async with _client() as c:
        r = await c.get(pic if pic.startswith("http") else url + pic)
        if r.status_code != 200:
            return None
        return r.content, r.headers.get("content-type", "image/jpeg")


async def calendars():
    async with _client() as c:
        r = await c.get("/api/calendars")
        r.raise_for_status()
        return r.json()


async def calendar_events(entity_id, start, end):
    async with _client() as c:
        r = await c.get(f"/api/calendars/{entity_id}", params={"start": start, "end": end})
        r.raise_for_status()
        return r.json()


async def weather_entity(entity_id):
    st = await states()
    return st.get(entity_id)


async def notify_services():
    """The notify.* services HA has (the iPhone app shows up as mobile_app_<phone name>)."""
    async with _client() as c:
        r = await c.get("/api/services")
        r.raise_for_status()
        for d in r.json():
            if d.get("domain") == "notify":
                return sorted(d.get("services", {}).keys(), key=lambda s: (not s.startswith("mobile_app"), s))
    return []


async def notify(service: str, title: str, message: str, url: str | None = None):
    service = service.removeprefix("notify.")
    data = {"title": title, "message": message}
    if url:
        data["data"] = {"url": url, "clickAction": url, "group": "preston-os"}
    async with _client() as c:
        r = await c.post(f"/api/services/notify/{service}", json=data)
        r.raise_for_status()
