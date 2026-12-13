"""Preston OS hub: the homepage. Signs you in, then serves the Today/Home/Money/Work/Me PWA and
small JSON endpoints that read Home Assistant, weather, calendars and the budget app."""
import asyncio
import os
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import feeds, ha, store

HERE = Path(__file__).parent
VERSION = (HERE / "VERSION").read_text().strip()
STATIC = HERE / "static"
COOKIE = "hub_session"
OPEN_PATHS = {"/api/auth", "/api/login", "/api/setup", "/api/hub/health", "/api/auth/verify"}

app = FastAPI(title="Preston OS hub", version=VERSION, docs_url=None, redoc_url=None)


@app.on_event("startup")
def _startup():
    store.init()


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

SECRET_KEYS = {"ha_token", "budget_token"}
PLAIN_KEYS = {"ha_url", "budget_url", "budget_public_url", "location", "calendars", "rooms", "media_player", "name"}
ENV_FOR = {"ha_url": "HA_URL", "ha_token": "HA_TOKEN", "budget_url": "BUDGET_URL", "budget_token": "BUDGET_TOKEN",
           "budget_public_url": "BUDGET_PUBLIC_URL"}


@app.get("/api/settings")
def get_settings():
    out = {k: store.conf(k, ENV_FOR.get(k), None) for k in PLAIN_KEYS}
    out["location"] = feeds.location()
    out["calendars"] = store.get("calendars", []) or []
    out["rooms"] = store.get("rooms", {}) or {}
    for k in SECRET_KEYS:
        out[k + "_set"] = bool(store.conf(k, ENV_FOR.get(k)))
    out["from_env"] = sorted(k for k, env in ENV_FOR.items() if os.environ.get(env))
    out["version"] = VERSION
    return out


@app.post("/api/settings")
async def save_settings(req: Request):
    b = await body(req)
    for k in ("ha_url", "budget_url", "budget_public_url"):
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
