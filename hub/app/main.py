"""Preston OS hub: the homepage. Signs you in, then serves the Today/Home/Money/Work/Me PWA and
small JSON endpoints that read Home Assistant, weather, calendars and the budget app."""
import asyncio
import os
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import daily, feeds, ha, habits, reminders, store

HERE = Path(__file__).parent
VERSION = (HERE / "VERSION").read_text().strip()
STATIC = HERE / "static"
COOKIE = "hub_session"
OPEN_PATHS = {"/api/auth", "/api/login", "/api/setup", "/api/hub/health", "/api/auth/verify"}

app = FastAPI(title="Preston OS hub", version=VERSION, docs_url=None, redoc_url=None)


@app.on_event("startup")
async def _startup():
    store.init()
    daily.init()
    habits.init()
    app.state.reminders = asyncio.create_task(reminders.loop())


# ---------------------------------------------------------------- auth

@app.middleware("http")
async def require_login(request: Request, call_next):
    p = request.url.path
    if p.startswith("/api/") and p not in OPEN_PATHS:
        user = store.session_user(request.cookies.get(COOKIE))
        if not user:
            return JSONResponse({"detail": "login required"}, status_code=401)
        request.state.user = user
    resp = await call_next(request)
    if p.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


def _set_cookie(resp, req, tok):
    resp.set_cookie(COOKIE, tok, max_age=store.SESSION_DAYS * 86400, httponly=True, samesite="lax",
                    secure=req.headers.get("x-forwarded-proto") == "https" or req.url.scheme == "https")


async def body(req):
    try:
        return await req.json()
    except Exception:
        return {}


@app.get("/api/auth")
def auth_state(request: Request):
    user = store.session_user(request.cookies.get(COOKIE))
    return {"setup": not store.has_users(), "ok": bool(user), "user": user and user["username"], "version": VERSION}


@app.get("/api/auth/verify")
def auth_verify(request: Request):
    """For Caddy forward_auth later: 200 if the hub cookie is good, 401 otherwise."""
    user = store.session_user(request.cookies.get(COOKIE))
    if not user:
        return Response(status_code=401)
    return Response(status_code=200, headers={"Remote-User": user["username"]})


@app.post("/api/setup")
async def setup(req: Request):
    if store.has_users():
        raise HTTPException(409, "Already set up")
    b = await body(req)
    pw = str(b.get("password", ""))
    if len(pw) < 8:
        raise HTTPException(400, "Use at least 8 characters")
    with store.db() as con:
        store.create_user(con, b.get("username") or "preston", pw)
    tok = store.login(b.get("username") or "preston", pw, req.headers.get("user-agent", ""))
    resp = JSONResponse({"ok": True})
    _set_cookie(resp, req, tok)
    return resp


@app.post("/api/login")
async def login(req: Request):
    b = await body(req)
    tok = store.login(str(b.get("username") or "preston"), str(b.get("password", "")), req.headers.get("user-agent", ""))
    if not tok:
        await asyncio.sleep(1)
        raise HTTPException(401, "Wrong username or password")
    resp = JSONResponse({"ok": True})
    _set_cookie(resp, req, tok)
    return resp


@app.post("/api/logout")
def logout(request: Request):
    store.logout(request.cookies.get(COOKIE, ""))
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE)
    return resp


@app.post("/api/password")
async def password(req: Request):
    b = await body(req)
    if len(str(b.get("new", ""))) < 8:
        raise HTTPException(400, "Use at least 8 characters")
    if not store.change_password(req.state.user["id"], str(b.get("old", "")), str(b["new"])):
        raise HTTPException(400, "Current password is wrong")
    return {"ok": True}


# ---------------------------------------------------------------- module contract (the hub's own)

@app.get("/api/hub/health")
def health():
    return {"ok": True, "app": "hub", "version": VERSION, "hub_api": 1}


@app.get("/api/hub/manifest")
def manifest():
    return {"app": "hub", "name": "Preston OS", "version": VERSION, "hub_api": 1, "tiles": [], "actions": []}


# ---------------------------------------------------------------- feeds

def _fail(e):
    if isinstance(e, httpx.HTTPStatusError):
        return {"error": f"{e.response.status_code} from {e.request.url.host}"}
    if isinstance(e, httpx.HTTPError):
        try:
            host = e.request.url.host
        except Exception:
            host = "the service"
        return {"error": f"Can't reach {host} ({e.__class__.__name__})"}
    return {"error": f"{e.__class__.__name__}: {e}"[:200]}


@app.get("/api/weather")
async def weather():
    try:
        return await feeds.weather()
    except Exception as e:
        return _fail(e)


@app.get("/api/calendar")
async def calendar(days: int = 7):
    try:
        return await feeds.calendar(min(days, 31))
    except Exception as e:
        return {"configured": True, "events": [], **_fail(e)}


@app.get("/api/gym")
async def gym():
    try:
        return await feeds.gym()
    except Exception as e:
        return {"configured": True, **_fail(e)}


@app.get("/api/triturf")
async def triturf():
    try:
        return await feeds.triturf()
    except Exception as e:
        return {"configured": True, **_fail(e)}


@app.post("/api/triturf/{action}")
async def triturf_action(action: str, req: Request):
    if action not in ("add_idea", "add_task"):
        raise HTTPException(404, "Unknown action")
    b = await body(req)
    if not str(b.get("title", "")).strip():
        raise HTTPException(400, "Type something first")
    try:
        return await feeds.triturf_action(action, {k: b[k] for k in ("title", "kind", "area", "due", "notes") if k in b})
    except ValueError as e:
        raise HTTPException(400, str(e))
    except httpx.HTTPError as e:
        raise HTTPException(502, _fail(e)["error"])


@app.get("/api/budget")
async def budget():
    try:
        return await feeds.budget()
    except Exception as e:
        return {"configured": True, **_fail(e)}


@app.get("/api/home")
async def home():
    if not ha.configured():
        return {"configured": False}
    try:
        return {"configured": True, **await ha.home()}
    except Exception as e:
        return {"configured": True, **_fail(e)}


@app.post("/api/home/room/{area_id}/{scene}")
async def room_scene(area_id: str, scene: str, req: Request):
    b = await body(req)
    try:
        await ha.room_scene(area_id, scene, b.get("brightness"))
    except KeyError:
        raise HTTPException(404, "Unknown room or scene")
    return await home()


@app.post("/api/home/entity/{entity_id}/{action}")
async def entity_action(entity_id: str, action: str, req: Request):
    try:
        await ha.entity_action(entity_id, action, await body(req))
    except PermissionError as e:
        raise HTTPException(403, str(e))
    return await home()


@app.get("/api/home/art/{entity_id}")
async def media_art(entity_id: str):
    got = await ha.art(entity_id)
    if not got:
        raise HTTPException(404)
    return Response(got[0], media_type=got[1], headers={"Cache-Control": "private, max-age=300"})


# ---------------------------------------------------------------- settings

SECRET_KEYS = {"ha_token", "budget_token", "gym_token", "triturf_token"}
PLAIN_KEYS = {"ha_url", "budget_url", "budget_public_url", "location", "calendars", "rooms", "media_player", "name",
              "notify_service", "digest_time", "digest_on", "hub_public_url", "gym_url", "gym_public_url",
              "triturf_url", "triturf_public_url"}
ENV_FOR = {"ha_url": "HA_URL", "ha_token": "HA_TOKEN", "budget_url": "BUDGET_URL", "budget_token": "BUDGET_TOKEN",
           "budget_public_url": "BUDGET_PUBLIC_URL", "hub_public_url": "HUB_PUBLIC_URL",
           "gym_url": "GYM_URL", "gym_token": "GYM_TOKEN", "gym_public_url": "GYM_PUBLIC_URL",
           "triturf_url": "TRITURF_URL", "triturf_token": "TRITURF_TOKEN", "triturf_public_url": "TRITURF_PUBLIC_URL"}


@app.get("/api/settings")
def get_settings():
    out = {k: store.conf(k, ENV_FOR.get(k), None) for k in PLAIN_KEYS}
    out["location"] = feeds.location()
    out["calendars"] = store.get("calendars", []) or []
    out["rooms"] = store.get("rooms", {}) or {}
    out["digest_time"] = out["digest_time"] or "07:00"
    out["digest_on"] = out["digest_on"] is not False
    for k in SECRET_KEYS:
        out[k + "_set"] = bool(store.conf(k, ENV_FOR.get(k)))
    out["from_env"] = sorted(k for k, env in ENV_FOR.items() if os.environ.get(env))
    out["version"] = VERSION
    return out


@app.post("/api/settings")
async def save_settings(req: Request):
    b = await body(req)
    for k in ("ha_url", "budget_url", "budget_public_url", "gym_url", "gym_public_url", "triturf_url", "triturf_public_url"):
        if k in b:
            b[k] = _clean_url(b[k])
    for k in SECRET_KEYS & b.keys():
        b[k] = str(b[k] or "").strip()
    for k, v in b.items():
        if k in PLAIN_KEYS or (k in SECRET_KEYS and v):
            store.put(k, v)
        elif k in SECRET_KEYS and v == "":
            continue  # blank = keep the saved token
    if {"ha_url", "ha_token"} & b.keys():
        ha._cache.clear()
    if {"calendars", "location"} & b.keys():
        feeds.bust("ics"); feeds.bust("weather")
    if {"budget_url", "budget_token"} & b.keys():
        feeds.bust("budget")
    if {"gym_url", "gym_token"} & b.keys():
        feeds.bust("gym")
    if {"triturf_url", "triturf_token"} & b.keys():
        feeds.bust("triturf")
    return get_settings()


def _clean_url(u):
    u = str(u or "").strip().rstrip("/")
    if u and "://" not in u:
        u = "http://" + u
    return u


@app.post("/api/settings/test/ha")
async def test_ha(req: Request):
    b = await body(req)
    saved_url, saved_tok = ha.cfg()
    url = _clean_url(b.get("ha_url")) or saved_url
    tok = str(b.get("ha_token") or "").strip() or saved_tok
    if not url or not tok:
        return {"ok": False, "error": "Add the Home Assistant URL and token first"}
    try:
        return await ha.ping(url, tok)
    except Exception as e:
        return {"ok": False, **_fail(e)}


@app.get("/api/settings/ha-calendars")
async def ha_calendars():
    if not ha.configured():
        return []
    try:
        return await ha.calendars()
    except Exception:
        return []


@app.get("/api/settings/geocode")
async def geocode(q: str):
    try:
        return await feeds.geocode(q)
    except Exception as e:
        return []


# ---------------------------------------------------------------- daily: to-dos, routines, vehicles

def _guard(fn, *a):
    try:
        return fn(*a)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except KeyError:
        raise HTTPException(404, "Not found")


@app.get("/api/daily")
def daily_all():
    return {"tasks": daily.list_tasks(), "routines": daily.list_routines(), "vehicles": daily.list_vehicles(),
            "summary": daily.summary(), "areas": daily.AREAS, "today": daily.today().isoformat(),
            "starters": {k: {"label": v["label"], "items": [i["title"] for i in v["items"]]} for k, v in daily.STARTERS.items()}}


@app.get("/api/daily/summary")
def daily_summary():
    return daily.summary()


@app.post("/api/daily/tasks")
async def task_add(req: Request):
    return {"id": _guard(daily.save_task, await body(req))}


@app.post("/api/daily/tasks/{tid}")
async def task_edit(tid: int, req: Request):
    return {"id": _guard(daily.save_task, await body(req), tid)}


@app.post("/api/daily/tasks/{tid}/done")
async def task_done(tid: int, req: Request):
    daily.set_task_done(tid, (await body(req)).get("done", True) is not False)
    return {"ok": True}


@app.delete("/api/daily/tasks/{tid}")
def task_del(tid: int):
    daily.delete_task(tid)
    return {"ok": True}


@app.post("/api/daily/tasks-clear")
def task_clear():
    daily.clear_done()
    return {"ok": True}


# ---------------------------------------------------------------- habits (Daily tab + Today tile)

async def _gym_sync():
    """Check off 'gym' habits for days the gym app has a finished workout."""
    try:
        g = await feeds.gym()
    except Exception:
        return
    if not g.get("configured") or g.get("error"):
        return
    days = list(g.get("workout_days") or [])
    days += [w.get("day") for w in (g.get("done_today") or []) if w]
    if g.get("last"):
        days.append(g["last"].get("day"))
    habits.sync_auto("gym", [d for d in days if d])


@app.get("/api/habits")
async def habits_all(archived: int = 0):
    await _gym_sync()
    s = habits.summary()
    if archived:
        s["archived"] = [h for h in habits.listing(True) if h["archived"]]
    s["starters"] = [x["name"] for x in habits.STARTERS]
    return s


@app.post("/api/habits")
async def habit_add(req: Request):
    return {"id": _guard(habits.save, await body(req))}


@app.post("/api/habits/starters")
def habit_starters():
    return {"added": habits.add_starters()}


@app.post("/api/habits/{hid}")
async def habit_edit(hid: int, req: Request):
    return {"id": _guard(habits.save, await body(req), hid)}


@app.post("/api/habits/{hid}/check")
async def habit_check(hid: int, req: Request):
    b = await body(req)
    return {"count": _guard(habits.check, hid, b.get("day"), b.get("count"), bool(b.get("toggle")))}


@app.post("/api/habits/{hid}/archive")
async def habit_archive(hid: int, req: Request):
    habits.archive(hid, (await body(req)).get("archived", True) is not False)
    return {"ok": True}


@app.post("/api/habits/{hid}/move")
async def habit_move(hid: int, req: Request):
    habits.move(hid, int((await body(req)).get("step") or 0))
    return {"ok": True}


@app.delete("/api/habits/{hid}")
def habit_del(hid: int):
    habits.delete(hid)
    return {"ok": True}


@app.post("/api/daily/routines")
async def routine_add(req: Request):
    return {"id": _guard(daily.save_routine, await body(req))}


@app.post("/api/daily/routines/{rid}")
async def routine_edit(rid: int, req: Request):
    return {"id": _guard(daily.save_routine, await body(req), rid)}


@app.post("/api/daily/routines/{rid}/done")
async def routine_done(rid: int, req: Request):
    return _guard(daily.complete_routine, rid, bool((await body(req)).get("skip")))


@app.post("/api/daily/routines/{rid}/undo")
async def routine_undo(rid: int, req: Request):
    b = await body(req)
    daily.undo_routine(rid, b["prev_due"], b.get("prev_last"))
    return {"ok": True}


@app.delete("/api/daily/routines/{rid}")
def routine_del(rid: int):
    daily.delete_routine(rid)
    return {"ok": True}


@app.post("/api/daily/starters/{key}")
def routine_starter(key: str):
    return {"added": _guard(daily.add_starter, key)}


@app.post("/api/daily/vehicles")
async def vehicle_add(req: Request):
    return {"id": _guard(daily.save_vehicle, await body(req))}


@app.post("/api/daily/vehicles/{vid}")
async def vehicle_edit(vid: int, req: Request):
    return {"id": _guard(daily.save_vehicle, await body(req), vid)}


@app.delete("/api/daily/vehicles/{vid}")
def vehicle_del(vid: int):
    daily.delete_vehicle(vid)
    return {"ok": True}


@app.post("/api/daily/vehicles/{vid}/odometer")
async def odometer_add(vid: int, req: Request):
    b = await body(req)
    try:
        miles = int(str(b.get("miles", "")).replace(",", ""))
    except ValueError:
        raise HTTPException(400, "Type the mileage")
    _guard(daily.log_odometer, vid, miles, b.get("day") or None)
    return daily.vehicle(vid)


@app.delete("/api/daily/odometer/{log_id}")
def odometer_del(log_id: int):
    daily.delete_odometer(log_id)
    return {"ok": True}


@app.post("/api/daily/vehicles/{vid}/items")
async def item_add(vid: int, req: Request):
    return {"id": _guard(daily.save_item, vid, await body(req))}


@app.post("/api/daily/vehicles/{vid}/items/{iid}")
async def item_edit(vid: int, iid: int, req: Request):
    return {"id": _guard(daily.save_item, vid, await body(req), iid)}


@app.delete("/api/daily/items/{iid}")
def item_del(iid: int):
    daily.delete_item(iid)
    return {"ok": True}


@app.post("/api/daily/vehicles/{vid}/service")
async def service_add(vid: int, req: Request):
    _guard(daily.log_service, vid, await body(req))
    return daily.vehicle(vid)


@app.delete("/api/daily/service/{log_id}")
def service_del(log_id: int):
    daily.delete_service(log_id)
    return {"ok": True}


@app.get("/api/settings/notify-services")
async def notify_services():
    if not ha.configured():
        return []
    try:
        return await ha.notify_services()
    except Exception:
        return []


@app.post("/api/daily/test-reminder")
async def test_reminder():
    try:
        return await reminders.send_digest(force=True)
    except Exception as e:
        return {"ok": False, **_fail(e)}


# ---------------------------------------------------------------- the page

@app.get("/sw.js")
def sw():
    js = (STATIC / "sw.js").read_text().replace("__VERSION__", VERSION)
    return Response(js, media_type="application/javascript", headers={"Cache-Control": "no-cache"})


@app.get("/")
def index():
    html = (STATIC / "index.html").read_text().replace("__VERSION__", VERSION)
    return Response(html, media_type="text/html", headers={"Cache-Control": "no-cache"})


app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/manifest.webmanifest")
def manifest_file():
    return FileResponse(STATIC / "manifest.webmanifest", media_type="application/manifest+json")
