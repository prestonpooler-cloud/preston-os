"""Preston OS gym app: workout logger, routines, progress and the JACK weekly coach.

Runs as its own container (like budget). The hub reads /api/hub/today with a bearer token for its
Today tile; everything else needs the app's own sign-in.
"""
import asyncio
import os
import secrets
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import coach, gym, store

HERE = Path(__file__).parent
VERSION = (HERE / "VERSION").read_text().strip()
STATIC = HERE / "static"
COOKIE = "gym_session"
OPEN_PATHS = {"/api/auth", "/api/login", "/api/setup", "/api/hub/health"}
TOKEN_PATHS = {"/api/hub/today", "/api/hub/manifest", "/api/health/ingest"}
HUB_TOKEN = os.environ.get("HUB_TOKEN", "")

app = FastAPI(title="Preston OS gym", version=VERSION, docs_url=None, redoc_url=None)


@app.on_event("startup")
async def _startup():
    store.init()
    gym.init()
    coach.init()


# ---------------------------------------------------------------- auth

def _bearer(request):
    h = request.headers.get("authorization", "")
    return h[7:].strip() if h.lower().startswith("bearer ") else request.query_params.get("token", "")


@app.middleware("http")
async def require_login(request: Request, call_next):
    p = request.url.path
    if p.startswith("/api/") and p not in OPEN_PATHS:
        user = store.session_user(request.cookies.get(COOKIE))
        ok = bool(user)
        if not ok and p in TOKEN_PATHS:
            tok = _bearer(request)
            if p == "/api/health/ingest":
                ok = bool(tok) and secrets.compare_digest(tok, gym.ingest_token())
            else:
                ok = bool(HUB_TOKEN) and bool(tok) and secrets.compare_digest(tok, HUB_TOKEN)
        if not ok:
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


@app.get("/api/auth")
def auth_state(request: Request):
    user = store.session_user(request.cookies.get(COOKIE))
    return {"setup": not store.has_users(), "ok": bool(user), "user": user and user["username"], "version": VERSION}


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


# ---------------------------------------------------------------- hub contract

@app.get("/api/hub/health")
def hub_health():
    return {"ok": True, "app": "gym", "version": VERSION, "hub_api": 1}


@app.get("/api/hub/manifest")
def hub_manifest():
    return {"app": "gym", "name": "Gym", "version": VERSION, "hub_api": 1,
            "tiles": [{"id": "today", "shape": "summary", "title": "Gym"}],
            "actions": [{"id": "log_weight", "title": "Log body weight",
                         "schema": {"type": "object", "properties": {"weight": {"type": "number"}}, "required": ["weight"]}}]}


def _today_plan():
    p = coach.current_plan()
    if p and p.get("status") != "ready":
        p = p.get("fallback")
    if not p or not p.get("plan"):
        return None, None
    t = gym.today().isoformat()
    days = p["plan"]["days"]
    today = next((d for d in days if d["date"] == t), None)
    upcoming = next((d for d in days if d["date"] > t and not d["workout_id"]), None)
    slim = lambda d: d and {"ref": d["ref"], "name": d["name"], "focus": d.get("focus", ""), "date": d["date"],
                            "done": bool(d["workout_id"]), "exercises": [e["name"] for e in d["exercises"]]}
    return slim(today), {"title": p["plan"]["title"], "days": len(days), "done": sum(1 for d in days if d["workout_id"]),
                         "next": slim(upcoming)}


@app.get("/api/hub/today")
def hub_today():
    s = gym.summary()
    s["plan_today"], s["plan"] = _today_plan()
    s["version"] = VERSION
    return s


# ---------------------------------------------------------------- app data

@app.get("/api/state")
def state():
    s = hub_today()
    s["routines"] = gym.list_routines()
    s["coach"] = coach.current_plan()
    s["coach_ready"] = bool(coach.config()["url"])
    s["starters"] = {k: {"label": v["label"], "routines": [r[0] for r in v["routines"]]} for k, v in gym.STARTERS.items()}
    return s


@app.get("/api/exercises")
def exercises():
    return {"exercises": gym.list_exercises(), "muscles": gym.MUSCLES}


@app.post("/api/exercises")
async def exercise_add(req: Request):
    return {"id": guard(gym.save_exercise, await body(req))}


@app.get("/api/exercises/{eid}")
def exercise_get(eid: int):
    return guard(gym.exercise_detail, eid)


@app.post("/api/exercises/{eid}")
async def exercise_edit(eid: int, req: Request):
    return {"id": guard(gym.save_exercise, await body(req), eid)}


@app.delete("/api/exercises/{eid}")
def exercise_del(eid: int):
    gym.archive_exercise(eid)
    return {"ok": True}


@app.get("/api/routines")
def routines():
    return gym.list_routines()


@app.post("/api/routines")
async def routine_add(req: Request):
    return {"id": guard(gym.save_routine, await body(req))}


@app.post("/api/routines/{rid}")
async def routine_edit(rid: int, req: Request):
    return {"id": guard(gym.save_routine, await body(req), rid)}


@app.post("/api/routines/{rid}/move")
async def routine_move(rid: int, req: Request):
    guard(gym.move_routine, rid, int((await body(req)).get("d", 1)))
    return {"ok": True}


@app.delete("/api/routines/{rid}")
def routine_del(rid: int):
    gym.delete_routine(rid)
    return {"ok": True}


@app.post("/api/starters/{key}")
def starter(key: str):
    return {"added": guard(gym.add_starter, key)}


@app.get("/api/workouts")
def workouts(limit: int = 30, offset: int = 0):
    return gym.history(min(limit, 100), offset)


@app.get("/api/workouts/current")
def workout_current():
    return {"workout": gym.current()}


@app.post("/api/workouts/start")
async def workout_start(req: Request):
    b = await body(req)
    if b.get("plan_ref"):
        day = guard(coach.plan_day, str(b["plan_ref"]))
        return guard(gym.start, name=day["name"], items=day["exercises"], plan_ref=str(b["plan_ref"]))
    return guard(gym.start, routine_id=b.get("routine_id"), name=b.get("name"))


@app.get("/api/workouts/{wid}")
def workout_get(wid: int):
    return guard(gym.get_workout, wid)


@app.post("/api/workouts/{wid}")
async def workout_save(wid: int, req: Request):
    return guard(gym.save, wid, await body(req))


@app.post("/api/workouts/{wid}/finish")
async def workout_finish(wid: int, req: Request):
    return guard(gym.finish, wid, await body(req))


@app.delete("/api/workouts/{wid}")
def workout_del(wid: int):
    gym.discard(wid)
    return {"ok": True}


@app.get("/api/progress")
def progress():
    return {**gym.stats(), "activity": gym.activity(90), "prs": gym.recent_prs(90, 30)}


@app.post("/api/weight")
async def weight(req: Request):
    b = await body(req)
    guard(gym.log_weight, b.get("weight"), b.get("day"))
    return gym.activity(90)


@app.post("/api/hub/actions/log_weight")
async def action_log_weight(req: Request):
    return await weight(req)


@app.post("/api/health/ingest")
async def health_ingest(req: Request):
    return guard(gym.ingest, await body(req))


# ---------------------------------------------------------------- JACK coach

@app.get("/api/coach")
def coach_state():
    return {"plan": coach.current_plan(), "profile": coach.profile(), "config": coach.config(),
            "week_start": coach.week_start_for().isoformat()}


@app.post("/api/coach/profile")
async def coach_profile(req: Request):
    return coach.save_profile(await body(req))


@app.post("/api/coach/build")
async def coach_build(req: Request):
    b = await body(req)
    if b.get("profile"):
        coach.save_profile(b["profile"])
    return {"id": guard(coach.start_build, b.get("request", ""), b.get("week_start"))}


@app.post("/api/coach/plans/{pid}/routines")
def coach_routines(pid: int):
    return {"added": guard(coach.save_as_routines, pid)}


@app.post("/api/coach/days/{ref}")
async def coach_day(ref: str, req: Request):
    guard(coach.edit_day, ref, await body(req))
    return coach.current_plan()


@app.delete("/api/coach/plans/{pid}")
def coach_dismiss(pid: int):
    coach.dismiss(pid)
    return {"ok": True}


@app.get("/api/coach/test")
async def coach_test():
    try:
        return await coach.models()
    except httpx.HTTPError as e:
        return {"ok": False, "error": f"Can't reach Ollama at {coach.config()['url']} ({e.__class__.__name__})"}


# ---------------------------------------------------------------- settings

PLAIN = {"ai_url": "AI_URL", "ai_model": "AI_MODEL"}
INTS = {"gym_week_goal", "gym_steps_goal", "gym_default_rest"}


@app.get("/api/settings")
def get_settings(request: Request):
    host = request.headers.get("x-forwarded-host") or request.headers.get("host", "")
    scheme = request.headers.get("x-forwarded-proto") or request.url.scheme
    return {**gym.settings(), **coach.config(), "version": VERSION,
            "from_env": sorted(k for k, env in PLAIN.items() if os.environ.get(env)),
            "hub_token_set": bool(HUB_TOKEN), "ingest_url": f"{scheme}://{host}/api/health/ingest",
            "ingest_token": gym.ingest_token(), "last_ingest": store.get("gym_last_ingest")}


@app.post("/api/settings")
async def save_settings(req: Request):
    b = await body(req)
    for k, v in b.items():
        if k in PLAIN:
            store.put(k, str(v).strip().rstrip("/") or None)
        elif k in INTS:
            n = gym._num(v, int)
            if n:
                store.put(k, n)
    if b.get("rotate_ingest"):
        gym.ingest_token(rotate=True)
    return get_settings(req)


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
