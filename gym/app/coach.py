"""JACK coach: asks the local Ollama model to build this week's workouts from Preston's profile,
his recent training and the exercise library. Nothing leaves the network.

The model only picks exercises, sets, reps and rest. Weights come from your own history when
you start the day, so a model guess never puts 315 on the bar.
"""
import asyncio
import json
import os
import re
import time
from datetime import date, timedelta

import httpx

from . import gym, store

DEFAULT_URL = os.environ.get("AI_URL", "")
DEFAULT_MODEL = os.environ.get("AI_MODEL", "qwen3:14b")
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

SCHEMA = """
CREATE TABLE IF NOT EXISTS gym_plans (
  id INTEGER PRIMARY KEY, week_start TEXT NOT NULL, created REAL NOT NULL, status TEXT NOT NULL DEFAULT 'building',
  profile TEXT NOT NULL DEFAULT '{}', request TEXT NOT NULL DEFAULT '', plan TEXT, error TEXT, model TEXT, seconds REAL
);
"""

PROFILE_DEFAULT = {
    "goal": "Build muscle", "days": 4, "minutes": 60, "experience": "Intermediate", "equipment": "Full gym",
    "weekdays": [0, 1, 3, 4], "cardio": "1-2 short sessions", "focus": "", "avoid": "",
}

PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "note": {"type": "string"},
        "days": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "weekday": {"type": "integer", "minimum": 0, "maximum": 6},
                "name": {"type": "string"},
                "focus": {"type": "string"},
                "exercises": {"type": "array", "items": {
                    "type": "object",
                    "properties": {
                        "exercise": {"type": "string"}, "sets": {"type": "integer"},
                        "reps_lo": {"type": "integer"}, "reps_hi": {"type": "integer"},
                        "rest": {"type": "integer"}, "note": {"type": "string"},
                    },
                    "required": ["exercise", "sets", "reps_lo", "reps_hi", "rest"]}},
            },
            "required": ["weekday", "name", "exercises"]}},
    },
    "required": ["title", "days"],
}

ALIASES = {   # names models like to use -> library names
    "Cable Fly": "Chest Fly (Cable)", "Cable Crossover": "Chest Fly (Cable)", "Military Press": "Overhead Press",
    "OHP": "Overhead Press", "Back Squat": "Squat", "Barbell Squat": "Squat", "Conventional Deadlift": "Deadlift",
    "RDL": "Romanian Deadlift", "Bent Over Row": "Barbell Row", "Bent-Over Row": "Barbell Row", "Pullup": "Pull-up",
    "Pull Up": "Pull-up", "Chin Up": "Chin-up", "Lat Pull-down": "Lat Pulldown", "Cable Row": "Seated Cable Row",
    "Triceps Pushdown": "Tricep Pushdown", "Rope Pushdown": "Tricep Pushdown", "Bicep Curl": "Dumbbell Curl",
    "Biceps Curl": "Dumbbell Curl", "Lying Leg Curl": "Leg Curl", "Seated Leg Curl": "Leg Curl", "Standing Calf Raise": "Calf Raise",
    "Split Squat": "Bulgarian Split Squat", "Lunges": "Walking Lunge", "Treadmill Walk": "Treadmill", "Incline Walk": "Treadmill",
    "Stairmaster": "Stair Climber", "Rower": "Rowing Machine", "Dumbbell Lateral Raise": "Lateral Raise", "Side Lateral Raise": "Lateral Raise",
}

_tasks = {}


def init():
    with store.db() as con:
        con.executescript(SCHEMA)
        # a restart mid-build leaves a plan stuck on "building"
        con.execute("UPDATE gym_plans SET status='error', error='The app restarted while JACK was working. Try again.' WHERE status='building'")


def config():
    return {"url": str(store.conf("ai_url", "AI_URL", DEFAULT_URL) or "").rstrip("/"),
            "model": store.conf("ai_model", "AI_MODEL", DEFAULT_MODEL) or DEFAULT_MODEL}


def profile():
    return {**PROFILE_DEFAULT, **(store.get("coach_profile", {}) or {})}


def save_profile(b):
    p = profile()
    for k in PROFILE_DEFAULT:
        if k in b:
            p[k] = b[k]
    p["days"] = max(1, min(7, int(gym._num(p["days"], int) or 4)))
    p["minutes"] = max(20, min(150, int(gym._num(p["minutes"], int) or 60)))
    p["weekdays"] = sorted({int(x) for x in (p.get("weekdays") or []) if str(x).isdigit() and 0 <= int(x) <= 6})
    store.put("coach_profile", p)
    return p


async def models():
    c = config()
    if not c["url"]:
        return {"ok": False, "error": "Add JACK's Ollama address first", "models": []}
    async with httpx.AsyncClient(timeout=8) as cl:
        r = await cl.get(c["url"] + "/api/tags")
        r.raise_for_status()
        names = [m["name"] for m in r.json().get("models", [])]
    return {"ok": True, "models": names, "model": c["model"], "has_model": c["model"] in names}


# ---------------------------------------------------------------- what JACK knows about you

def _history_brief(weeks=4):
    since = time.time() - weeks * 7 * 86400
    with store.db() as con:
        ws = con.execute("SELECT id, name, day, source, health_type FROM gym_workouts WHERE ended IS NOT NULL AND started>? ORDER BY started",
                         (since,)).fetchall()
        lines = []
        for w in ws:
            if w["source"] == "health":
                lines.append(f"- {w['day']}: {w['health_type'] or w['name']} (from Apple Watch)")
                continue
            ex = gym._workout(con, w["id"], with_prev=False)["exercises"]
            parts = [f"{e['name']} top {gym._best_line(e)} ({len([s for s in e['sets'] if not s['warmup']])} sets)" for e in ex]
            lines.append(f"- {w['day']} {w['name']}: " + "; ".join(parts))
        tops = []
        for e in con.execute("""SELECT DISTINCT e.id, e.name FROM gym_exercises e JOIN gym_sets s ON s.exercise_id=e.id
                                JOIN gym_workouts w ON w.id=s.workout_id WHERE w.ended IS NOT NULL AND e.kind='weight'"""):
            b = gym.bests(con, e["id"])
            if b["e1rm"]:
                tops.append(f"{e['name']} est. 1RM {b['e1rm']:g} lb")
    return lines[-24:], tops[:20]


def _prompt(p, request, prev_plan):
    with store.db() as con:
        lib = con.execute("SELECT name, muscle, kind FROM gym_exercises WHERE archived=0 ORDER BY muscle, name").fetchall()
    by_muscle = {}
    for e in lib:
        by_muscle.setdefault(e["muscle"], []).append(e["name"])
    lines, tops = _history_brief()
    act = gym.activity(7)
    days = ", ".join(WEEKDAYS[d] for d in p["weekdays"]) if p.get("weekdays") else "any days"
    out = [
        "You are JACK (Just Another Cocky Know-it-all), Preston's personal assistant and strength coach. "
        "Preston is a college-age guy in West Tennessee who works on his family's sod farm. Build his workout plan for the coming week.",
        "",
        "His setup:",
        f"- Goal: {p['goal']}",
        f"- Experience: {p['experience']}",
        f"- Training days: {p['days']} per week, preferably on {days}",
        f"- Time per session: about {p['minutes']} minutes including warm-up",
        f"- Equipment: {p['equipment']}",
        f"- Cardio: {p['cardio']}",
    ]
    if p.get("focus"):
        out.append(f"- Wants extra focus on: {p['focus']}")
    if p.get("avoid"):
        out.append(f"- Avoid / injuries: {p['avoid']}")
    out += ["", "Last 4 weeks of training:"] + (lines or ["- Nothing logged yet. Treat this as week one and pick sensible volume."])
    if tops:
        out += ["", "Current strength: " + "; ".join(tops)]
    if act.get("days"):
        steps = [d["steps"] for d in act["days"] if d.get("steps")]
        if steps:
            out.append(f"Average steps last week: {round(sum(steps) / len(steps))}")
    out += ["", "Exercise library (use these exact names whenever possible; only invent a name if nothing here fits):"]
    out += [f"- {m}: " + ", ".join(names) for m, names in by_muscle.items()]
    if prev_plan:
        out += ["", "The plan you gave him last time:", json.dumps(prev_plan)[:3000]]
    if request:
        out += ["", f"What he asked for this time: {request}"]
    out += ["",
            "Rules:",
            f"- Exactly {p['days']} training days. weekday is 0=Monday ... 6=Sunday. Don't put the same muscle group on back-to-back days.",
            "- Fit each day in the time limit: roughly 4-7 exercises. Big compound lift first.",
            "- sets 1-6. reps_lo/reps_hi are the rep range (for timed holds like Plank use seconds; for cardio put minutes in both).",
            "- rest is seconds between sets (60-90 accessories, 120-180 heavy compounds).",
            "- Progress from his history: keep what's working, rotate stale accessories, and address muscle groups he's been skipping.",
            "- note per exercise is optional, max 12 words (cue or intent, e.g. 'pause at the bottom', 'last set to failure').",
            "- title: a short name for the week. note: 2-3 sentences explaining the week, in JACK's voice: confident, a little sarcastic, actually useful. No emojis.",
            "Answer only with the JSON."]
    return "\n".join(out)


def _match_exercises(plan):
    """Map the model's exercise names to the library; add the ones it invented as custom exercises."""
    with store.db() as con:
        lib = {r["name"].lower(): dict(r) for r in con.execute("SELECT id, name, kind, muscle FROM gym_exercises WHERE archived=0")}
    norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower().replace("dumbbell", "db").replace("barbell", "bb"))
    by_norm = {norm(k): v for k, v in lib.items()}
    for alias, real in ALIASES.items():
        if real.lower() in lib:
            by_norm.setdefault(norm(alias), lib[real.lower()])
    days = []
    for d in plan.get("days") or []:
        exs = []
        for e in d.get("exercises") or []:
            name = str(e.get("exercise", "")).strip()
            if not name:
                continue
            hit = lib.get(name.lower()) or by_norm.get(norm(name))
            if not hit:
                hit = next((v for k, v in by_norm.items() if k and (k in norm(name) or norm(name) in k) and len(k) > 4), None)
            if not hit:
                eid = gym.save_exercise({"name": name[:60], "muscle": "Other", "kind": "weight"})
                hit = {"id": eid, "name": name[:60], "kind": "weight", "muscle": "Other"}
                lib[name.lower()] = hit
                by_norm[norm(name)] = hit
            lo = max(1, int(gym._num(e.get("reps_lo"), int) or 8))
            exs.append({"exercise_id": hit["id"], "name": hit["name"], "kind": hit["kind"], "muscle": hit["muscle"],
                        "sets": max(1, min(6, int(gym._num(e.get("sets"), int) or 3))), "reps_lo": lo,
                        "reps_hi": max(lo, int(gym._num(e.get("reps_hi"), int) or lo)),
                        "rest": max(30, min(300, int(gym._num(e.get("rest"), int) or 90))), "note": str(e.get("note") or "")[:120]})
        if exs:
            wd = int(gym._num(d.get("weekday"), int) or 0) % 7
            days.append({"weekday": wd, "name": str(d.get("name") or WEEKDAYS[wd])[:40], "focus": str(d.get("focus") or "")[:80],
                         "exercises": exs})
    days.sort(key=lambda d: d["weekday"])
    return {"title": str(plan.get("title") or "This week")[:60], "note": str(plan.get("note") or "")[:600], "days": days}


def week_start_for(d: date | None = None):
    """Plans cover Monday-Sunday. From Friday on, build for next week."""
    d = d or gym.today()
    ws = d - timedelta(days=d.weekday())
    return ws + timedelta(days=7) if d.weekday() >= 4 else ws


async def _build(pid, p, request, prev):
    c = config()
    t0 = time.time()
    try:
        prompt = _prompt(p, request, prev)
        async with httpx.AsyncClient(timeout=httpx.Timeout(600, connect=10)) as cl:
            r = await cl.post(c["url"] + "/api/chat", json={
                "model": c["model"], "stream": False, "format": PLAN_SCHEMA, "think": False, "keep_alive": "10m",
                "options": {"temperature": 0.6, "num_ctx": 8192},
                "messages": [{"role": "user", "content": prompt}]})
            if r.status_code == 400 and "think" in r.text:   # older Ollama without the think flag
                r = await cl.post(c["url"] + "/api/chat", json={
                    "model": c["model"], "stream": False, "format": PLAN_SCHEMA, "options": {"temperature": 0.6, "num_ctx": 8192},
                    "messages": [{"role": "user", "content": prompt + "\n/no_think"}]})
            r.raise_for_status()
            content = r.json()["message"]["content"]
        content = re.sub(r"<think>.*?</think>", "", content, flags=re.S).strip()
        plan = _match_exercises(json.loads(content))
        if not plan["days"]:
            raise ValueError("JACK sent back an empty week")
        with store.db() as con:
            con.execute("UPDATE gym_plans SET status='ready', plan=?, model=?, seconds=? WHERE id=?",
                        (json.dumps(plan), c["model"], round(time.time() - t0, 1), pid))
    except Exception as e:
        if isinstance(e, httpx.HTTPStatusError):
            msg = f"Ollama answered {e.response.status_code}: {e.response.text[:160]}"
        elif isinstance(e, httpx.TimeoutException):
            msg = "JACK took longer than 10 minutes. Is the model loaded on the GPU?"
        elif isinstance(e, httpx.HTTPError):
            msg = f"Can't reach Ollama at {c['url']} ({e.__class__.__name__})"
        elif isinstance(e, (ValueError, KeyError)):
            msg = f"JACK's answer didn't parse ({e}). Try again."
        else:
            msg = f"{e.__class__.__name__}: {e}"[:200]
        with store.db() as con:
            con.execute("UPDATE gym_plans SET status='error', error=?, seconds=? WHERE id=?", (msg, round(time.time() - t0, 1), pid))
    finally:
        _tasks.pop(pid, None)


def start_build(request="", week_start=None):
    if not config()["url"]:
        raise ValueError("Add JACK's Ollama address in Settings first")
    with store.db() as con:
        if con.execute("SELECT 1 FROM gym_plans WHERE status='building'").fetchone():
            raise ValueError("JACK is already working on a plan")
    ws = week_start or week_start_for().isoformat()
    cur = current_plan()
    prev = cur["plan"] if cur and cur.get("plan") else None
    p = profile()
    with store.db() as con:
        pid = con.execute("INSERT INTO gym_plans(week_start, created, profile, request) VALUES (?,?,?,?)",
                          (ws, time.time(), json.dumps(p), str(request)[:500])).lastrowid
    _tasks[pid] = asyncio.get_event_loop().create_task(_build(pid, p, str(request)[:500], prev))
    return pid


def _row(r):
    if not r:
        return None
    d = dict(r)
    d["plan"] = json.loads(d["plan"]) if d["plan"] else None
    d["profile"] = json.loads(d["profile"] or "{}")
    if d["plan"]:
        ws = date.fromisoformat(d["week_start"])
        with store.db() as con:
            done = {row["plan_ref"]: row["id"] for row in con.execute(
                "SELECT plan_ref, id FROM gym_workouts WHERE plan_ref LIKE ? AND ended IS NOT NULL", (f"{d['id']}:%",))}
        for i, day in enumerate(d["plan"]["days"]):
            day["date"] = (ws + timedelta(days=day["weekday"])).isoformat()
            day["ref"] = f"{d['id']}:{i}"
            day["workout_id"] = done.get(day["ref"])
    return d


def current_plan():
    """The newest plan that's building, or the newest ready plan for this week or later."""
    ws = (gym.today() - timedelta(days=gym.today().weekday())).isoformat()
    with store.db() as con:
        r = con.execute("SELECT * FROM gym_plans WHERE status IN ('building','error') AND created>? ORDER BY id DESC LIMIT 1",
                        (time.time() - 3600,)).fetchone()
        ready = con.execute("SELECT * FROM gym_plans WHERE status='ready' AND week_start>=? ORDER BY week_start DESC, id DESC LIMIT 1",
                            (ws,)).fetchone()
    if r and (not ready or r["id"] > ready["id"]):
        out = _row(r)
        out["fallback"] = _row(ready)
        return out
    return _row(ready)


def plan_day(ref):
    pid, i = ref.split(":")
    with store.db() as con:
        r = con.execute("SELECT * FROM gym_plans WHERE id=?", (int(pid),)).fetchone()
    p = _row(r)
    if not p or not p["plan"]:
        raise KeyError(ref)
    return p["plan"]["days"][int(i)]


def edit_day(ref, b):
    """Swap the weekday or drop/replace an exercise in a ready plan."""
    pid, i = ref.split(":")
    with store.db() as con:
        r = con.execute("SELECT plan FROM gym_plans WHERE id=?", (int(pid),)).fetchone()
        if not r or not r["plan"]:
            raise KeyError(ref)
        plan = json.loads(r["plan"])
        day = plan["days"][int(i)]
        if "weekday" in b:
            day["weekday"] = int(b["weekday"]) % 7
        if "exercises" in b:
            day["exercises"] = b["exercises"]
        con.execute("UPDATE gym_plans SET plan=? WHERE id=?", (json.dumps(plan), int(pid)))


def save_as_routines(pid):
    with store.db() as con:
        r = con.execute("SELECT plan FROM gym_plans WHERE id=?", (pid,)).fetchone()
    if not r or not r["plan"]:
        raise KeyError(pid)
    n = 0
    for d in json.loads(r["plan"])["days"]:
        gym.save_routine({"name": d["name"], "notes": d.get("focus", ""), "items": d["exercises"]})
        n += 1
    return n


def dismiss(pid):
    with store.db() as con:
        con.execute("DELETE FROM gym_plans WHERE id=? AND status<>'ready'", (pid,))
