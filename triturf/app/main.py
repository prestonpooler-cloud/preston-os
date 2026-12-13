"""Preston OS · Tri Turf: the content and work tracker for Tri Turf Sod Farm.

Video and photo production, the social posting calendar, campaigns, shoots, IT and marketing tasks,
accounts/renewals, the brand asset library, caption snippets and leads by source. Own container and own
logins (admin / editor / viewer) so family can use Tri Turf without the rest of Preston OS. The hub reads
/api/hub/today with a bearer token for its tile."""
import asyncio
import csv
import io
import json
import os
import secrets
from datetime import date, timedelta
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response

from fastapi.staticfiles import StaticFiles

from . import jack, store, turf
from . import playbook as pb

HERE = Path(__file__).parent
VERSION = (HERE / "VERSION").read_text().strip()
STATIC = HERE / "static"
COOKIE = "triturf_session"
OPEN_PATHS = {"/api/auth", "/api/login", "/api/setup", "/api/hub/health"}
TOKEN_PATHS = {"/api/hub/today", "/api/hub/manifest", "/api/hub/actions/add_idea", "/api/hub/actions/add_task"}
SELF_PATHS = {"/api/logout", "/api/password", "/api/quote"}       # any signed-in user, even a viewer, may POST these
HUB_TOKEN = os.environ.get("HUB_TOKEN", "")
TABLES = {"posts", "shoots", "campaigns", "tasks", "systems", "assets", "snippets", "leads", "items", "orders"}

app = FastAPI(title="Preston OS Tri Turf", version=VERSION, docs_url=None, redoc_url=None)


@app.on_event("startup")
async def _startup():
    store.init()
    turf.init()


# ---------------------------------------------------------------- auth

def _bearer(request):
    h = request.headers.get("authorization", "")
    return h[7:].strip() if h.lower().startswith("bearer ") else ""


@app.middleware("http")
async def require_login(request: Request, call_next):
    p = request.url.path
    if p.startswith("/api/") and p not in OPEN_PATHS:
        user = store.session_user(request.cookies.get(COOKIE))
        if not user and p in TOKEN_PATHS:
            tok = _bearer(request)
            if HUB_TOKEN and tok and secrets.compare_digest(tok, HUB_TOKEN):
                user = {"id": 0, "username": "hub", "name": "Hub", "role": "editor"}
        if not user:
            return JSONResponse({"detail": "login required"}, status_code=401)
        if request.method != "GET" and p not in SELF_PATHS:
            if user["role"] == "viewer":
                return JSONResponse({"detail": "Your login is view-only"}, status_code=403)
            if (p.startswith("/api/users") or p in ("/api/settings", "/api/import")) and user["role"] != "admin":
                return JSONResponse({"detail": "Only an admin can change that"}, status_code=403)
        if p.startswith("/api/users") and user["role"] != "admin":
            return JSONResponse({"detail": "Only an admin can see users"}, status_code=403)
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
        b = await req.json()
        return b if isinstance(b, dict) else {}
    except Exception:
        return {}


def guard(fn, *a, **k):
    try:
        return fn(*a, **k)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except KeyError:
        raise HTTPException(404, "Not found")


async def aguard(coro):
    try:
        return await coro
    except ValueError as e:
        raise HTTPException(400, str(e))
    except KeyError:
        raise HTTPException(404, "Not found")


@app.get("/api/auth")
def auth_state(request: Request):
    user = store.session_user(request.cookies.get(COOKIE))
    return {"setup": not store.has_users(), "ok": bool(user), "user": user, "version": VERSION}


@app.post("/api/setup")
async def setup(req: Request):
    if store.has_users():
        raise HTTPException(409, "Already set up")
    b = await body(req)
    uname = b.get("username") or "preston"
    with store.db() as con:
        guard(store.create_user, con, uname, str(b.get("password", "")), "admin", b.get("name") or "Preston")
    tok = store.login(uname, str(b["password"]), req.headers.get("user-agent", ""))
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
    if not store.change_password(req.state.user["id"], str(b.get("old", "")), str(b["new"]), req.cookies.get(COOKIE, "")):
        raise HTTPException(400, "Current password is wrong")
    return {"ok": True}


# ---------------------------------------------------------------- users (admin)

@app.get("/api/users")
def users():
    return store.list_users()


@app.post("/api/users")
async def user_add(req: Request):
    b = await body(req)
    with store.db() as con:
        uid = guard(store.create_user, con, b.get("username", ""), str(b.get("password", "")), b.get("role", "editor"), b.get("name", ""))
    return {"id": uid}


@app.post("/api/users/{uid}")
async def user_edit(uid: int, req: Request):
    guard(store.update_user, uid, await body(req), req.state.user["id"])
    return {"ok": True}


@app.delete("/api/users/{uid}")
def user_del(uid: int, request: Request):
    guard(store.delete_user, uid, request.state.user["id"])
    return {"ok": True}


# ---------------------------------------------------------------- hub contract

@app.get("/api/hub/health")
def hub_health():
    return {"ok": True, "app": "triturf", "version": VERSION, "hub_api": 1}


@app.get("/api/hub/manifest")
def hub_manifest():
    return {"app": "triturf", "name": "Tri Turf", "version": VERSION, "hub_api": 1,
            "tiles": [{"id": "today", "shape": "summary", "title": "Tri Turf"}],
            "actions": [
                {"id": "add_idea", "title": "Add a Tri Turf content idea",
                 "schema": {"type": "object", "properties": {"title": {"type": "string"}, "kind": {"type": "string", "enum": list(pb.KINDS)},
                                                             "notes": {"type": "string"}}, "required": ["title"]}},
                {"id": "add_task", "title": "Add a Tri Turf IT or marketing task",
                 "schema": {"type": "object", "properties": {"title": {"type": "string"}, "area": {"type": "string", "enum": pb.TASK_AREAS},
                                                             "due": {"type": "string", "format": "date"}}, "required": ["title"]}}]}


@app.get("/api/hub/today")
def hub_today():
    s = turf.summary()
    s["version"] = VERSION
    return s


@app.post("/api/hub/actions/add_idea")
async def action_add_idea(req: Request):
    b = await body(req)
    return guard(turf.save, "items", {"title": b.get("title"), "kind": b.get("kind") or "post", "notes": b.get("notes"),
                                      "stage": "idea"}, user=req.state.user)


@app.post("/api/hub/actions/add_task")
async def action_add_task(req: Request):
    b = await body(req)
    return guard(turf.save, "tasks", {"title": b.get("title"), "area": b.get("area") or "Marketing", "due": b.get("due")},
                 user=req.state.user)


# ---------------------------------------------------------------- overview

@app.get("/api/meta")
def meta(request: Request):
    return {"version": VERSION, "me": request.state.user, "people": turf.people(),
            "stages": pb.STAGES, "platforms": pb.PLATFORMS, "kinds": {k: v[0] for k, v in pb.KINDS.items()},
            "kind_platforms": {k: v[1] for k, v in pb.KINDS.items()},
            "pillars": pb.PILLARS, "products": pb.PRODUCTS, "task_areas": pb.TASK_AREAS, "task_status": pb.TASK_STATUS,
            "system_kinds": pb.SYSTEM_KINDS, "asset_kinds": pb.ASSET_KINDS, "snippet_kinds": pb.SNIPPET_KINDS,
            "lead_sources": pb.LEAD_SOURCES, "lead_status": pb.LEAD_STATUS, "post_goals": turf.post_goals(),
            "grasses": pb.GRASSES, "order_status": pb.ORDER_STATUS, "services": pb.SERVICES, "units": pb.UNITS, "pricing": turf.pricing(),
            "brand": store.get("brand") or {}, "jack": bool(jack.config()["url"]), "today": turf.today().isoformat()}


@app.get("/api/today")
def today_view():
    return {**turf.summary(), "insights": turf.insights(30)}


@app.get("/api/insights")
def insights(days: int = 30):
    return turf.insights(max(7, min(days, 365)))


@app.get("/api/calendar")
def calendar(start: str, end: str):
    try:
        s, e = date.fromisoformat(start), date.fromisoformat(end)
    except ValueError:
        raise HTTPException(400, "Use dates like 2027-04-01")
    if e < s or (e - s).days > 120:
        raise HTTPException(400, "Pick up to 120 days")
    return turf.calendar(s, e)


# ---------------------------------------------------------------- content pieces

@app.get("/api/board")
def board(archived: bool = False):
    return {"items": turf.board(archived)}


@app.get("/api/items/{iid}")
def item_get(iid: int):
    return guard(turf.item_detail, iid)


@app.post("/api/items/{iid}/check")
async def item_check(iid: int, req: Request):
    b = await body(req)
    guard(turf.toggle_check, "items", iid, "checklist", b.get("idx"), b.get("done"), b.get("text"), bool(b.get("remove")))
    return guard(turf.item_detail, iid)


@app.post("/api/items/{iid}/slots")
async def item_slots(iid: int, req: Request):
    b = await body(req)
    guard(turf.item_detail, iid)
    guard(turf.add_platform_slots, iid, b.get("platforms") or [], b.get("at") or None)
    return guard(turf.item_detail, iid)


@app.post("/api/items/{iid}/duplicate")
def item_dup(iid: int, request: Request):
    return guard(turf.duplicate_item, iid, request.state.user)


@app.post("/api/shoots/{sid}/check")
async def shoot_check(sid: int, req: Request):
    b = await body(req)
    field = b.get("field") if b.get("field") in ("shots", "gear") else "shots"
    return guard(turf.toggle_check, "shoots", sid, field, b.get("idx"), b.get("done"), b.get("text"), bool(b.get("remove")))


@app.post("/api/shoots/{sid}/items")
async def shoot_link(sid: int, req: Request):
    """Attach content pieces to a shoot (one shoot usually feeds a reel, a photo set and a couple of posts)."""
    b = await body(req)
    guard(turf.get, "shoots", sid)
    for iid in b.get("item_ids") or []:
        guard(turf.save, "items", {"shoot_id": sid}, int(iid))
    return {"ok": True}


@app.get("/api/shoots/{sid}")
def shoot_get(sid: int):
    s = guard(turf.get, "shoots", sid)
    s["items"] = turf.listing("items", "shoot_id=?", (sid,), "id")
    return s


@app.post("/api/starters/tasks")
def starter_tasks(request: Request):
    return {"added": turf.add_starter_tasks(request.state.user)}


@app.post("/api/starters/systems")
def starter_systems():
    return {"added": turf.add_starter_systems()}


# ---------------------------------------------------------------- JACK

async def _item_for_jack(iid):
    if not iid:
        raise HTTPException(400, "Pick a content piece")
    return guard(turf.item_detail, int(iid))


@app.post("/api/jack/captions")
async def jack_captions(req: Request):
    b = await body(req)
    it = await _item_for_jack(b.get("item_id"))
    plats = b.get("platforms") or [p["platform"] for p in it["posts"]] or it["platforms"]
    return {"captions": await aguard(jack.captions(it, plats, str(b.get("extra", ""))[:500]))}


@app.post("/api/jack/shotlist")
async def jack_shotlist(req: Request):
    b = await body(req)
    it = await _item_for_jack(b.get("item_id"))
    return {"shots": await aguard(jack.shotlist(it, str(b.get("extra", ""))[:500]))}


@app.post("/api/jack/ideas")
async def jack_ideas(req: Request):
    b = await body(req)
    month = int(b.get("month") or turf.today().month)
    if not 1 <= month <= 12:
        raise HTTPException(400, "Month should be 1-12")
    recent = [r["title"] for r in turf.listing("items", "archived=0", (), "id DESC", 40)]
    return {"ideas": await aguard(jack.ideas(month, max(3, min(int(b.get("count") or 8), 12)), str(b.get("extra", ""))[:500], recent))}


@app.get("/api/jack/test")
async def jack_test():
    try:
        return await jack.models()
    except httpx.HTTPError as e:
        return {"ok": False, "error": f"Can't reach Ollama at {jack.config()['url']} ({e.__class__.__name__})"}


# ---------------------------------------------------------------- settings + calendar feed

def _feed_token(rotate=False):
    tok = store.get("ics_token")
    if not tok or rotate:
        tok = secrets.token_urlsafe(24)
        store.put("ics_token", tok)
    return tok


def _origin(request):
    pub = str(store.conf("public_url", "PUBLIC_URL", "") or "").rstrip("/")
    if pub:
        return pub
    host = request.headers.get("x-forwarded-host") or request.headers.get("host", "")
    scheme = request.headers.get("x-forwarded-proto") or request.url.scheme
    return f"{scheme}://{host}"


@app.post("/api/quote")
async def make_quote(req: Request):
    return guard(turf.quote, await body(req))


@app.get("/api/settings")
def get_settings(request: Request):
    out = {"version": VERSION, "brand": store.get("brand") or {}, "post_goals": turf.post_goals(),
           **jack.config(), "from_env": sorted(k for k, env in {"ai_url": "AI_URL", "ai_model": "AI_MODEL", "public_url": "PUBLIC_URL"}.items() if os.environ.get(env)),
           "default_gear": store.get("default_gear") or pb.DEFAULT_GEAR, "hub_token_set": bool(HUB_TOKEN),
           "public_url": store.conf("public_url", "PUBLIC_URL", ""), "pricing": turf.pricing()}
    if request.state.user["role"] == "admin":
        out["ics_url"] = f"{_origin(request)}/cal/{_feed_token()}.ics"
    return out


@app.post("/api/settings")
async def save_settings(req: Request):
    b = await body(req)
    if "brand" in b and isinstance(b["brand"], dict):
        store.put("brand", {k: str(b["brand"].get(k) or "").strip()[:500] for k in ("phone", "website", "area", "notes")})
    if "post_goals" in b and isinstance(b["post_goals"], dict):
        g = {}
        for k, v in b["post_goals"].items():
            if k in pb.PLATFORM_KEYS:
                try:
                    g[k] = max(0, min(30, int(v or 0)))
                except (TypeError, ValueError):
                    raise HTTPException(400, "Weekly goals should be numbers")
        store.put("post_goals", g)
    for k in ("ai_url", "ai_model", "public_url"):
        if k in b:
            store.put(k, str(b[k] or "").strip().rstrip("/") or None)
    if "default_gear" in b and isinstance(b["default_gear"], list):
        store.put("default_gear", [str(x).strip()[:80] for x in b["default_gear"] if str(x).strip()][:40])
    if isinstance(b.get("pricing"), dict):
        guard(turf.save_pricing, b["pricing"])
    if b.get("rotate_ics"):
        _feed_token(rotate=True)
    return get_settings(req)


@app.get("/cal/{token}.ics")
def ics_feed(token: str, request: Request):
    real = store.get("ics_token")
    if not real or not secrets.compare_digest(token, real):
        raise HTTPException(404)
    return Response(turf.ics(_origin(request)), media_type="text/calendar; charset=utf-8",
                    headers={"Cache-Control": "no-cache"})


# ---------------------------------------------------------------- generic tables

ORDER = {"tasks": "status='done', due IS NULL, due, priority DESC, id", "shoots": "day DESC, time",
         "campaigns": "status='done', COALESCE(start,'9999') DESC", "systems": "status!='active', renews IS NULL, renews, name",
         "assets": "kind, name", "snippets": "kind, name", "leads": "day DESC, id DESC", "posts": "at DESC",
         "items": "id DESC", "orders": "status IN ('delivered','paid','cancelled'), status='quote', day IS NULL, day, time"}


def _table(t):
    if t not in TABLES:
        raise HTTPException(404, "Not found")
    return t


@app.get("/api/export")
def export():
    data = json.dumps(turf.export_all(), indent=1)
    return Response(data, media_type="application/json",
                    headers={"Content-Disposition": f'attachment; filename="triturf-{turf.today()}.json"'})


@app.get("/api/export/{table}.csv")
def export_csv(table: str):
    t = _table(table)
    rows = turf.listing(t, order="id", limit=100000)
    cols = ["id", *turf.fields(t)]
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(cols)
    for r in rows:
        w.writerow([json.dumps(r[c]) if isinstance(r.get(c), (list, dict)) else r.get(c) for c in cols])
    return Response(buf.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="triturf-{t}-{turf.today()}.csv"'})


@app.post("/api/import")
async def import_all(req: Request):
    return guard(turf.import_all, await body(req))


@app.get("/api/{table}")
def table_list(table: str, all: bool = False):
    t = _table(table)
    where, args = "1=1", ()
    if t == "tasks" and not all:
        where, args = "status!='done' OR done_at>=?", ((turf.today() - timedelta(days=14)).isoformat(),)
    return {"rows": turf.listing(t, where, args, ORDER[t])}


@app.post("/api/{table}")
async def table_add(table: str, req: Request):
    t = _table(table)
    b = await body(req)
    row = guard(turf.save, t, b, user=req.state.user)
    if t == "items" and b.get("slots"):
        guard(turf.add_platform_slots, row["id"], row["platforms"], b.get("slot_at") or None)
    return row


@app.post("/api/{table}/{rid}")
async def table_edit(table: str, rid: int, req: Request):
    return guard(turf.save, _table(table), await body(req), rid, req.state.user)


@app.delete("/api/{table}/{rid}")
def table_del(table: str, rid: int):
    turf.delete(_table(table), rid)
    return {"ok": True}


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
