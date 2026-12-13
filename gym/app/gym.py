"""Gym: exercises, routines, workouts with sets/reps/weight, PRs, progress, and Apple Health activity.

Its own container and SQLite file (/data/gym.db); the hub reads /api/hub/today for the Today tile. Weights are in pounds. A workout that hasn't been
finished (ended IS NULL) is the one in progress; the phone saves it as you go so a locked screen
or a closed tab never loses a set.
"""
import json
import re
import secrets
import time
from datetime import date, datetime, timedelta

import os
from zoneinfo import ZoneInfo

from . import store

TZ = ZoneInfo(os.environ.get("TZ") or "America/Chicago")

SCHEMA = """
CREATE TABLE IF NOT EXISTS gym_exercises (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, muscle TEXT NOT NULL DEFAULT 'Other',
  kind TEXT NOT NULL DEFAULT 'weight',          -- weight | bodyweight | cardio | time
  step REAL NOT NULL DEFAULT 5, notes TEXT NOT NULL DEFAULT '', archived INTEGER NOT NULL DEFAULT 0, custom INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS gym_routines (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL DEFAULT 0,
  created REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS gym_routine_items (
  id INTEGER PRIMARY KEY, routine_id INTEGER NOT NULL, exercise_id INTEGER NOT NULL, position INTEGER NOT NULL,
  sets INTEGER NOT NULL DEFAULT 3, reps_lo INTEGER NOT NULL DEFAULT 8, reps_hi INTEGER NOT NULL DEFAULT 12,
  rest INTEGER NOT NULL DEFAULT 90
);
CREATE TABLE IF NOT EXISTS gym_workouts (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, routine_id INTEGER, day TEXT NOT NULL,
  started REAL NOT NULL, ended REAL, notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'app',           -- app | health
  health_uid TEXT UNIQUE, health_type TEXT, kcal REAL, avg_hr REAL, distance REAL,
  prs TEXT NOT NULL DEFAULT '[]', plan_ref TEXT
);
CREATE TABLE IF NOT EXISTS gym_sets (
  id INTEGER PRIMARY KEY, workout_id INTEGER NOT NULL, exercise_id INTEGER NOT NULL, ex_pos INTEGER NOT NULL,
  idx INTEGER NOT NULL, weight REAL, reps INTEGER, seconds INTEGER, distance REAL,
  warmup INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, rest INTEGER, target TEXT
);
CREATE INDEX IF NOT EXISTS gym_sets_ex ON gym_sets(exercise_id, workout_id);
CREATE TABLE IF NOT EXISTS gym_activity (
  day TEXT PRIMARY KEY, steps INTEGER, active_kcal REAL, exercise_min REAL, stand_hours REAL,
  weight REAL, resting_hr REAL, sleep_hours REAL, updated REAL NOT NULL
);
"""

# name, muscle, kind, step (lb jump when you progress)
EXERCISES = [
    ("Bench Press", "Chest", "weight", 5), ("Incline Bench Press", "Chest", "weight", 5),
    ("Incline Dumbbell Press", "Chest", "weight", 5), ("Dumbbell Bench Press", "Chest", "weight", 5),
    ("Chest Fly (Cable)", "Chest", "weight", 5), ("Pec Deck", "Chest", "weight", 5), ("Push-up", "Chest", "bodyweight", 0),
    ("Dips", "Chest", "bodyweight", 0),
    ("Overhead Press", "Shoulders", "weight", 5), ("Dumbbell Shoulder Press", "Shoulders", "weight", 5),
    ("Lateral Raise", "Shoulders", "weight", 2.5), ("Cable Lateral Raise", "Shoulders", "weight", 2.5),
    ("Rear Delt Fly", "Shoulders", "weight", 2.5), ("Face Pull", "Shoulders", "weight", 5), ("Shrug", "Shoulders", "weight", 10),
    ("Deadlift", "Back", "weight", 10), ("Barbell Row", "Back", "weight", 5), ("Dumbbell Row", "Back", "weight", 5),
    ("Lat Pulldown", "Back", "weight", 5), ("Seated Cable Row", "Back", "weight", 5), ("Pull-up", "Back", "bodyweight", 0),
    ("Chin-up", "Back", "bodyweight", 0), ("T-Bar Row", "Back", "weight", 5), ("Back Extension", "Back", "bodyweight", 0),
    ("Rack Pull", "Back", "weight", 10),
    ("Squat", "Legs", "weight", 10), ("Front Squat", "Legs", "weight", 5), ("Romanian Deadlift", "Legs", "weight", 10),
    ("Leg Press", "Legs", "weight", 10), ("Hack Squat", "Legs", "weight", 10), ("Bulgarian Split Squat", "Legs", "weight", 5),
    ("Walking Lunge", "Legs", "weight", 5), ("Leg Extension", "Legs", "weight", 5), ("Leg Curl", "Legs", "weight", 5),
    ("Hip Thrust", "Legs", "weight", 10), ("Calf Raise", "Legs", "weight", 10), ("Seated Calf Raise", "Legs", "weight", 5),
    ("Goblet Squat", "Legs", "weight", 5), ("Hip Adduction", "Legs", "weight", 5), ("Hip Abduction", "Legs", "weight", 5),
    ("Barbell Curl", "Arms", "weight", 5), ("Dumbbell Curl", "Arms", "weight", 2.5), ("Hammer Curl", "Arms", "weight", 2.5),
    ("Preacher Curl", "Arms", "weight", 5), ("Cable Curl", "Arms", "weight", 5), ("Tricep Pushdown", "Arms", "weight", 5),
    ("Overhead Tricep Extension", "Arms", "weight", 5), ("Skull Crusher", "Arms", "weight", 5),
    ("Close-Grip Bench Press", "Arms", "weight", 5),
    ("Plank", "Core", "time", 0), ("Hanging Leg Raise", "Core", "bodyweight", 0), ("Cable Crunch", "Core", "weight", 5),
    ("Ab Wheel", "Core", "bodyweight", 0), ("Russian Twist", "Core", "bodyweight", 0),
    ("Treadmill", "Cardio", "cardio", 0), ("Stair Climber", "Cardio", "cardio", 0), ("Bike", "Cardio", "cardio", 0),
    ("Rowing Machine", "Cardio", "cardio", 0), ("Elliptical", "Cardio", "cardio", 0), ("Walk", "Cardio", "cardio", 0),
    ("Run", "Cardio", "cardio", 0),
]
MUSCLES = ["Chest", "Back", "Shoulders", "Legs", "Arms", "Core", "Cardio", "Other"]

# Starter routines: (name, [(exercise, sets, reps_lo, reps_hi, rest), ...])
STARTERS = {
    "ppl": {"label": "Push / Pull / Legs", "routines": [
        ("Push", [("Bench Press", 4, 5, 8, 150), ("Overhead Press", 3, 6, 10, 120), ("Incline Dumbbell Press", 3, 8, 12, 90),
                  ("Lateral Raise", 3, 12, 15, 60), ("Tricep Pushdown", 3, 10, 15, 60)]),
        ("Pull", [("Deadlift", 3, 3, 5, 180), ("Pull-up", 3, 6, 10, 120), ("Barbell Row", 3, 6, 10, 120),
                  ("Face Pull", 3, 12, 15, 60), ("Dumbbell Curl", 3, 10, 12, 60)]),
        ("Legs", [("Squat", 4, 5, 8, 180), ("Romanian Deadlift", 3, 8, 10, 120), ("Leg Press", 3, 10, 12, 90),
                  ("Leg Curl", 3, 10, 15, 60), ("Calf Raise", 4, 10, 15, 60)]),
    ]},
    "ul": {"label": "Upper / Lower", "routines": [
        ("Upper", [("Bench Press", 4, 5, 8, 150), ("Barbell Row", 4, 6, 10, 120), ("Dumbbell Shoulder Press", 3, 8, 12, 90),
                   ("Lat Pulldown", 3, 8, 12, 90), ("Dumbbell Curl", 2, 10, 12, 60), ("Tricep Pushdown", 2, 10, 15, 60)]),
        ("Lower", [("Squat", 4, 5, 8, 180), ("Romanian Deadlift", 3, 8, 10, 120), ("Bulgarian Split Squat", 3, 8, 12, 90),
                   ("Leg Curl", 3, 10, 15, 60), ("Calf Raise", 3, 10, 15, 60), ("Plank", 3, 30, 60, 60)]),
    ]},
    "full": {"label": "Full body (3 days)", "routines": [
        ("Full Body A", [("Squat", 3, 5, 8, 150), ("Bench Press", 3, 5, 8, 150), ("Barbell Row", 3, 6, 10, 120),
                         ("Lateral Raise", 2, 12, 15, 60), ("Plank", 2, 30, 60, 60)]),
        ("Full Body B", [("Deadlift", 3, 3, 5, 180), ("Overhead Press", 3, 6, 8, 120), ("Pull-up", 3, 6, 10, 120),
                         ("Walking Lunge", 2, 10, 12, 90), ("Hammer Curl", 2, 10, 12, 60)]),
    ]},
}


def init():
    with store.db() as con:
        con.executescript(SCHEMA)
        have = {r[0].lower() for r in con.execute("SELECT name FROM gym_exercises")}
        for name, muscle, kind, step in EXERCISES:
            if name.lower() not in have:
                con.execute("INSERT INTO gym_exercises(name, muscle, kind, step) VALUES (?,?,?,?)", (name, muscle, kind, step))


def today() -> date:
    return datetime.now(TZ).date()


def _day_of(ts: float) -> str:
    return datetime.fromtimestamp(ts, TZ).date().isoformat()


def _num(v, cast=float):
    """Numbers from Shortcuts come as 8,423 / '182.4 lb' / '' / None."""
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return cast(v)
    m = re.search(r"-?\d+(?:\.\d+)?", str(v).replace(",", ""))
    return cast(float(m.group())) if m else None


def e1rm(weight, reps):
    """Epley estimate; only trusted up to 12 reps."""
    if not weight or not reps or reps > 12:
        return None
    return round(weight * (1 + reps / 30.0), 1) if reps > 1 else float(weight)


def settings():
    return {"week_goal": int(store.get("gym_week_goal", 4) or 4), "steps_goal": int(store.get("gym_steps_goal", 8000) or 8000),
            "default_rest": int(store.get("gym_default_rest", 90) or 90), "bar": float(store.get("gym_bar", 45) or 45)}


def ingest_token(rotate=False):
    tok = store.get("gym_ingest_token")
    if rotate or not tok:
        tok = secrets.token_urlsafe(24)
        store.put("gym_ingest_token", tok)
    return tok


# ---------------------------------------------------------------- exercises

def list_exercises():
    with store.db() as con:
        rows = con.execute("""SELECT e.*, COUNT(DISTINCT s.workout_id) AS times, MAX(w.started) AS last
            FROM gym_exercises e LEFT JOIN gym_sets s ON s.exercise_id=e.id AND s.done=1
            LEFT JOIN gym_workouts w ON w.id=s.workout_id AND w.ended IS NOT NULL
            WHERE e.archived=0 GROUP BY e.id ORDER BY e.name""").fetchall()
        return [dict(r) for r in rows]


def save_exercise(b, eid=None):
    name = str(b.get("name", "")).strip()
    if not name:
        raise ValueError("Give the exercise a name")
    muscle = b.get("muscle") if b.get("muscle") in MUSCLES else "Other"
    kind = b.get("kind") if b.get("kind") in ("weight", "bodyweight", "cardio", "time") else "weight"
    step = _num(b.get("step")) or (5 if kind == "weight" else 0)
    with store.db() as con:
        clash = con.execute("SELECT id, archived FROM gym_exercises WHERE name=? COLLATE NOCASE", (name,)).fetchone()
        if clash and clash["id"] != eid:
            if clash["archived"] and not eid:
                con.execute("UPDATE gym_exercises SET archived=0, muscle=?, kind=? WHERE id=?", (muscle, kind, clash["id"]))
                return clash["id"]
            raise ValueError("You already have an exercise with that name")
        if eid:
            con.execute("UPDATE gym_exercises SET name=?, muscle=?, kind=?, step=?, notes=? WHERE id=?",
                        (name, muscle, kind, step, str(b.get("notes", "")), eid))
            return eid
        return con.execute("INSERT INTO gym_exercises(name, muscle, kind, step, notes, custom) VALUES (?,?,?,?,?,1)",
                           (name, muscle, kind, step, str(b.get("notes", "")))).lastrowid


def archive_exercise(eid):
    with store.db() as con:
        con.execute("UPDATE gym_exercises SET archived=1 WHERE id=?", (eid,))
        con.execute("DELETE FROM gym_routine_items WHERE exercise_id=?", (eid,))


# ---------------------------------------------------------------- routines

def list_routines():
    with store.db() as con:
        out = []
        for r in con.execute("SELECT * FROM gym_routines ORDER BY position, id"):
            items = con.execute("""SELECT i.*, e.name, e.muscle, e.kind FROM gym_routine_items i
                JOIN gym_exercises e ON e.id=i.exercise_id WHERE i.routine_id=? ORDER BY i.position""", (r["id"],)).fetchall()
            last = con.execute("SELECT MAX(started) FROM gym_workouts WHERE routine_id=? AND ended IS NOT NULL", (r["id"],)).fetchone()[0]
            out.append({**dict(r), "items": [dict(i) for i in items], "last": last and _day_of(last)})
        return out


def save_routine(b, rid=None):
    name = str(b.get("name", "")).strip()
    if not name:
        raise ValueError("Give the routine a name")
    items = b.get("items") or []
    with store.db() as con:
        if rid:
            if not con.execute("SELECT 1 FROM gym_routines WHERE id=?", (rid,)).fetchone():
                raise KeyError(rid)
            con.execute("UPDATE gym_routines SET name=?, notes=? WHERE id=?", (name, str(b.get("notes", "")), rid))
            con.execute("DELETE FROM gym_routine_items WHERE routine_id=?", (rid,))
        else:
            pos = con.execute("SELECT COALESCE(MAX(position), -1) + 1 FROM gym_routines").fetchone()[0]
            rid = con.execute("INSERT INTO gym_routines(name, notes, position, created) VALUES (?,?,?,?)",
                              (name, str(b.get("notes", "")), pos, time.time())).lastrowid
        for i, it in enumerate(items):
            lo = max(1, int(_num(it.get("reps_lo"), int) or 8))
            hi = max(lo, int(_num(it.get("reps_hi"), int) or lo))
            con.execute("INSERT INTO gym_routine_items(routine_id, exercise_id, position, sets, reps_lo, reps_hi, rest) VALUES (?,?,?,?,?,?,?)",
                        (rid, int(it["exercise_id"]), i, max(1, min(12, int(_num(it.get("sets"), int) or 3))), lo, hi,
                         max(0, min(600, int(_num(it.get("rest"), int) or 90)))))
        return rid


def delete_routine(rid):
    with store.db() as con:
        con.execute("DELETE FROM gym_routines WHERE id=?", (rid,))
        con.execute("DELETE FROM gym_routine_items WHERE routine_id=?", (rid,))
        con.execute("UPDATE gym_workouts SET routine_id=NULL WHERE routine_id=?", (rid,))


def move_routine(rid, d):
    with store.db() as con:
        ids = [r[0] for r in con.execute("SELECT id FROM gym_routines ORDER BY position, id")]
        if rid not in ids:
            raise KeyError(rid)
        i = ids.index(rid); j = i + (1 if d > 0 else -1)
        if 0 <= j < len(ids):
            ids[i], ids[j] = ids[j], ids[i]
        for p, x in enumerate(ids):
            con.execute("UPDATE gym_routines SET position=? WHERE id=?", (p, x))


def add_starter(key):
    st = STARTERS.get(key)
    if not st:
        raise KeyError(key)
    with store.db() as con:
        ids = {r["name"].lower(): r["id"] for r in con.execute("SELECT id, name FROM gym_exercises")}
    for name, items in st["routines"]:
        save_routine({"name": name, "items": [{"exercise_id": ids[e.lower()], "sets": s, "reps_lo": lo, "reps_hi": hi, "rest": rest}
                                              for e, s, lo, hi, rest in items]})
    return len(st["routines"])


def next_routine(con=None):
    """Rotation: the routine after the one you did last (by list order)."""
    rs = list_routines()
    if not rs:
        return None
    done = [r for r in rs if r["last"]]
    if not done:
        return rs[0]
    with store.db() as c:
        last = c.execute("SELECT routine_id FROM gym_workouts WHERE routine_id IS NOT NULL AND ended IS NOT NULL ORDER BY started DESC LIMIT 1").fetchone()
    ids = [r["id"] for r in rs]
    if not last or last[0] not in ids:
        return rs[0]
    return rs[(ids.index(last[0]) + 1) % len(rs)]


# ---------------------------------------------------------------- history lookups

def last_sets(con, exercise_id, before_workout=None):
    """Sets from the most recent finished workout that had this exercise."""
    q = """SELECT w.id, w.started FROM gym_workouts w JOIN gym_sets s ON s.workout_id=w.id
           WHERE s.exercise_id=? AND s.done=1 AND w.ended IS NOT NULL"""
    args = [exercise_id]
    if before_workout:
        q += " AND w.id<>?"; args.append(before_workout)
    w = con.execute(q + " ORDER BY w.started DESC LIMIT 1", args).fetchone()
    if not w:
        return None
    sets = con.execute("SELECT weight, reps, seconds, distance, warmup FROM gym_sets WHERE workout_id=? AND exercise_id=? AND done=1 ORDER BY idx",
                       (w["id"], exercise_id)).fetchall()
    return {"day": _day_of(w["started"]), "sets": [dict(s) for s in sets]}


def bests(con, exercise_id, before=None):
    q = """SELECT s.weight, s.reps, s.seconds, s.distance FROM gym_sets s JOIN gym_workouts w ON w.id=s.workout_id
           WHERE s.exercise_id=? AND s.done=1 AND s.warmup=0 AND w.ended IS NOT NULL"""
    args = [exercise_id]
    if before is not None:
        q += " AND w.started<?"; args.append(before)
    b = {"e1rm": 0, "weight": 0, "reps": 0, "seconds": 0, "distance": 0, "volume": 0}
    for s in con.execute(q, args):
        b["e1rm"] = max(b["e1rm"], e1rm(s["weight"], s["reps"]) or 0)
        b["weight"] = max(b["weight"], s["weight"] or 0)
        b["reps"] = max(b["reps"], s["reps"] or 0)
        b["seconds"] = max(b["seconds"], s["seconds"] or 0)
        b["distance"] = max(b["distance"], s["distance"] or 0)
        b["volume"] = max(b["volume"], (s["weight"] or 0) * (s["reps"] or 0))
    return b


# ---------------------------------------------------------------- workouts

def _workout(con, wid, with_prev=True):
    w = con.execute("SELECT * FROM gym_workouts WHERE id=?", (wid,)).fetchone()
    if not w:
        raise KeyError(wid)
    w = dict(w)
    w["prs"] = json.loads(w["prs"] or "[]")
    rows = con.execute("""SELECT s.*, e.name, e.muscle, e.kind, e.step FROM gym_sets s JOIN gym_exercises e ON e.id=s.exercise_id
                          WHERE s.workout_id=? ORDER BY s.ex_pos, s.idx""", (wid,)).fetchall()
    exs = []
    for r in rows:
        if not exs or exs[-1]["pos"] != r["ex_pos"]:
            target = json.loads(r["target"]) if r["target"] else None
            exs.append({"pos": r["ex_pos"], "exercise_id": r["exercise_id"], "name": r["name"], "muscle": r["muscle"],
                        "kind": r["kind"], "step": r["step"], "rest": r["rest"], "target": target, "sets": []})
        exs[-1]["sets"].append({k: r[k] for k in ("weight", "reps", "seconds", "distance", "warmup", "done")})
    if with_prev:
        for e in exs:
            e["prev"] = last_sets(con, e["exercise_id"], wid)
    w["exercises"] = exs
    w.update(_totals(exs))
    if w["ended"]:
        w["minutes"] = round((w["ended"] - w["started"]) / 60)
    return w


def _totals(exs):
    sets = [s for e in exs for s in e["sets"] if s["done"] and not s["warmup"]]
    return {"sets_done": len(sets), "volume": round(sum((s["weight"] or 0) * (s["reps"] or 0) for s in sets)),
            "exercise_count": sum(1 for e in exs if any(s["done"] for s in e["sets"]))}


def get_workout(wid):
    with store.db() as con:
        return _workout(con, wid)


def current():
    with store.db() as con:
        r = con.execute("SELECT id FROM gym_workouts WHERE ended IS NULL ORDER BY started DESC LIMIT 1").fetchone()
        return _workout(con, r["id"]) if r else None


def _write_sets(con, wid, exercises):
    con.execute("DELETE FROM gym_sets WHERE workout_id=?", (wid,))
    for p, e in enumerate(exercises or []):
        target = json.dumps(e["target"]) if e.get("target") else None
        for i, s in enumerate(e.get("sets") or []):
            con.execute("""INSERT INTO gym_sets(workout_id, exercise_id, ex_pos, idx, weight, reps, seconds, distance, warmup, done, rest, target)
                           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                        (wid, int(e["exercise_id"]), p, i, _num(s.get("weight")), _num(s.get("reps"), int), _num(s.get("seconds"), int),
                         _num(s.get("distance")), 1 if s.get("warmup") else 0, 1 if s.get("done") else 0,
                         _num(e.get("rest"), int), target))


def start(routine_id=None, name=None, items=None, plan_ref=None):
    """Start from a routine, from a list of items (a JACK plan day), or empty."""
    with store.db() as con:
        r = con.execute("SELECT id FROM gym_workouts WHERE ended IS NULL").fetchone()
        if r:
            return _workout(con, r["id"])   # only one in progress; hand that one back
    now = time.time()
    exercises, title = [], name or "Workout"
    if routine_id:
        rt = next((x for x in list_routines() if x["id"] == int(routine_id)), None)
        if not rt:
            raise KeyError(routine_id)
        title, items = rt["name"], rt["items"]
    if items:
        for it in items:
            sets = max(1, min(12, int(_num(it.get("sets"), int) or 3)))
            exercises.append({"exercise_id": it["exercise_id"], "rest": it.get("rest") or settings()["default_rest"],
                              "target": {"sets": sets, "lo": it.get("reps_lo"), "hi": it.get("reps_hi"), "note": it.get("note") or ""},
                              "sets": [{} for _ in range(sets)]})
    else:
        h = datetime.now(TZ).hour
        title = name or ("Morning workout" if h < 12 else "Afternoon workout" if h < 17 else "Evening workout")
    with store.db() as con:
        wid = con.execute("INSERT INTO gym_workouts(name, routine_id, day, started, plan_ref) VALUES (?,?,?,?,?)",
                          (title, int(routine_id) if routine_id else None, _day_of(now), now, plan_ref)).lastrowid
        _write_sets(con, wid, exercises)
        return _workout(con, wid)


def save(wid, b):
    with store.db() as con:
        w = con.execute("SELECT * FROM gym_workouts WHERE id=?", (wid,)).fetchone()
        if not w:
            raise KeyError(wid)
        con.execute("UPDATE gym_workouts SET name=?, notes=? WHERE id=?",
                    (str(b.get("name") or w["name"])[:80], str(b.get("notes", w["notes"])), wid))
        if "exercises" in b:
            _write_sets(con, wid, b["exercises"])
        if w["ended"] and b.get("started"):   # editing a past workout's date/time
            st = _num(b["started"]); dur = w["ended"] - w["started"]
            con.execute("UPDATE gym_workouts SET started=?, ended=?, day=? WHERE id=?", (st, st + dur, _day_of(st), wid))
        if w["ended"]:
            _store_prs(con, wid)
        return {"ok": True, "saved": time.time()}


def _store_prs(con, wid):
    w = con.execute("SELECT started FROM gym_workouts WHERE id=?", (wid,)).fetchone()
    prs = []
    ex_ids = [r[0] for r in con.execute("SELECT DISTINCT exercise_id FROM gym_sets WHERE workout_id=? AND done=1 AND warmup=0", (wid,))]
    for eid in ex_ids:
        before = bests(con, eid, w["started"])
        name, kind = con.execute("SELECT name, kind FROM gym_exercises WHERE id=?", (eid,)).fetchone()
        had = con.execute("""SELECT 1 FROM gym_sets s JOIN gym_workouts w ON w.id=s.workout_id WHERE s.exercise_id=? AND s.done=1
                             AND w.ended IS NOT NULL AND w.started<? LIMIT 1""", (eid, w["started"])).fetchone()
        if not had:
            continue   # first time doing it is a baseline, not a PR
        sets = con.execute("SELECT weight, reps, seconds, distance FROM gym_sets WHERE workout_id=? AND exercise_id=? AND done=1 AND warmup=0",
                           (wid, eid)).fetchall()
        best = {"e1rm": 0, "weight": 0, "reps": 0, "seconds": 0, "distance": 0}
        for s in sets:
            best["e1rm"] = max(best["e1rm"], e1rm(s["weight"], s["reps"]) or 0)
            best["weight"] = max(best["weight"], s["weight"] or 0)
            best["reps"] = max(best["reps"], s["reps"] or 0)
            best["seconds"] = max(best["seconds"], s["seconds"] or 0)
            best["distance"] = max(best["distance"], s["distance"] or 0)
        if kind == "weight":
            if best["weight"] > before["weight"]:
                prs.append({"exercise_id": eid, "name": name, "type": "weight", "value": best["weight"], "was": before["weight"]})
            elif best["e1rm"] > before["e1rm"] + 0.5:
                prs.append({"exercise_id": eid, "name": name, "type": "e1rm", "value": best["e1rm"], "was": before["e1rm"]})
        elif kind == "bodyweight" and best["reps"] > before["reps"]:
            prs.append({"exercise_id": eid, "name": name, "type": "reps", "value": best["reps"], "was": before["reps"]})
        elif kind == "time" and best["seconds"] > before["seconds"]:
            prs.append({"exercise_id": eid, "name": name, "type": "seconds", "value": best["seconds"], "was": before["seconds"]})
        elif kind == "cardio" and best["distance"] > before["distance"]:
            prs.append({"exercise_id": eid, "name": name, "type": "distance", "value": best["distance"], "was": before["distance"]})
    con.execute("UPDATE gym_workouts SET prs=? WHERE id=?", (json.dumps(prs), wid))
    return prs


def finish(wid, b=None):
    b = b or {}
    with store.db() as con:
        w = con.execute("SELECT * FROM gym_workouts WHERE id=?", (wid,)).fetchone()
        if not w:
            raise KeyError(wid)
    if "exercises" in b or "name" in b:
        save(wid, b)
    with store.db() as con:
        con.execute("DELETE FROM gym_sets WHERE workout_id=? AND done=0", (wid,))
        if not con.execute("SELECT 1 FROM gym_sets WHERE workout_id=?", (wid,)).fetchone():
            raise ValueError("Check off at least one set, or discard the workout")
        if not w["ended"]:
            con.execute("UPDATE gym_workouts SET ended=? WHERE id=?", (time.time(), wid))
        _store_prs(con, wid)
        _match_health(con, wid)
        return _workout(con, wid, with_prev=False)


def discard(wid):
    with store.db() as con:
        con.execute("DELETE FROM gym_sets WHERE workout_id=?", (wid,))
        con.execute("DELETE FROM gym_workouts WHERE id=?", (wid,))


def history(limit=30, offset=0):
    with store.db() as con:
        ws = con.execute("SELECT id FROM gym_workouts WHERE ended IS NOT NULL ORDER BY started DESC LIMIT ? OFFSET ?",
                         (limit, offset)).fetchall()
        out = []
        for r in ws:
            w = _workout(con, r["id"], with_prev=False)
            w["summary"] = [{"name": e["name"], "sets": len([s for s in e["sets"] if not s["warmup"]]),
                             "best": _best_line(e)} for e in w["exercises"]]
            del w["exercises"]
            out.append(w)
        total = con.execute("SELECT COUNT(*) FROM gym_workouts WHERE ended IS NOT NULL").fetchone()[0]
        return {"workouts": out, "total": total}


def _best_line(e):
    sets = [s for s in e["sets"] if not s["warmup"]] or e["sets"]
    if not sets:
        return ""
    if e["kind"] == "cardio":
        s = max(sets, key=lambda s: (s["distance"] or 0, s["seconds"] or 0))
        return " · ".join(x for x in [f"{s['distance']:g} mi" if s["distance"] else "", f"{round((s['seconds'] or 0) / 60)} min" if s["seconds"] else ""] if x)
    if e["kind"] == "time":
        return f"{max(s['seconds'] or 0 for s in sets)} sec"
    s = max(sets, key=lambda s: (e1rm(s["weight"], s["reps"]) or 0, s["weight"] or 0, s["reps"] or 0))
    return f"{s['weight']:g} × {s['reps'] or 0}" if s["weight"] else f"{s['reps'] or 0} reps"


# ---------------------------------------------------------------- progress

def exercise_detail(eid):
    with store.db() as con:
        e = con.execute("SELECT * FROM gym_exercises WHERE id=?", (eid,)).fetchone()
        if not e:
            raise KeyError(eid)
        rows = con.execute("""SELECT w.id, w.started, s.weight, s.reps, s.seconds, s.distance FROM gym_sets s
            JOIN gym_workouts w ON w.id=s.workout_id WHERE s.exercise_id=? AND s.done=1 AND s.warmup=0 AND w.ended IS NOT NULL
            ORDER BY w.started, s.idx""", (eid,)).fetchall()
        sessions = {}
        for r in rows:
            d = sessions.setdefault(r["id"], {"workout_id": r["id"], "day": _day_of(r["started"]), "sets": [], "e1rm": 0,
                                               "top": 0, "volume": 0, "reps": 0, "seconds": 0, "distance": 0})
            d["sets"].append({"weight": r["weight"], "reps": r["reps"], "seconds": r["seconds"], "distance": r["distance"]})
            d["e1rm"] = max(d["e1rm"], e1rm(r["weight"], r["reps"]) or 0)
            d["top"] = max(d["top"], r["weight"] or 0)
            d["reps"] = max(d["reps"], r["reps"] or 0)
            d["seconds"] = max(d["seconds"], r["seconds"] or 0)
            d["distance"] = max(d["distance"], r["distance"] or 0)
            d["volume"] += (r["weight"] or 0) * (r["reps"] or 0)
        # best weight for 1, 3, 5, 8, 10 reps
        rep_bests = {}
        for r in rows:
            if r["weight"] and r["reps"]:
                for n in (1, 3, 5, 8, 10):
                    if r["reps"] >= n and r["weight"] > rep_bests.get(n, (0,))[0]:
                        rep_bests[n] = (r["weight"], _day_of(r["started"]))
        return {**dict(e), "sessions": list(sessions.values()), "bests": bests(con, eid),
                "rep_bests": [{"reps": n, "weight": w, "day": d} for n, (w, d) in sorted(rep_bests.items())]}


def week_bounds(d: date):
    start = d - timedelta(days=d.weekday())   # Monday
    return start, start + timedelta(days=6)


def stats():
    t = today()
    ws, we = week_bounds(t)
    with store.db() as con:
        days = [r[0] for r in con.execute("SELECT DISTINCT day FROM gym_workouts WHERE ended IS NOT NULL AND day>=?",
                                          ((t - timedelta(days=7 * 26)).isoformat(),))]
        this_week = sorted(d for d in days if ws.isoformat() <= d <= we.isoformat())
        goal = settings()["week_goal"]
        # streak = consecutive weeks (ending this week or last) that hit the goal
        streak, wk = 0, ws
        per_week = {}
        for d in days:
            s, _ = week_bounds(date.fromisoformat(d))
            per_week[s] = per_week.get(s, 0) + 1
        if per_week.get(ws, 0) < goal:
            wk = ws - timedelta(days=7)
        while per_week.get(wk, 0) >= goal:
            streak += 1; wk -= timedelta(days=7)
        vol = con.execute("""SELECT COALESCE(SUM(s.weight*s.reps),0) FROM gym_sets s JOIN gym_workouts w ON w.id=s.workout_id
            WHERE s.done=1 AND s.warmup=0 AND w.ended IS NOT NULL AND w.day>=?""", (ws.isoformat(),)).fetchone()[0]
        weeks = []
        for i in range(11, -1, -1):
            s = ws - timedelta(days=7 * i)
            weeks.append({"start": s.isoformat(), "count": per_week.get(s, 0)})
        muscles = con.execute("""SELECT e.muscle, COUNT(*) n FROM gym_sets s JOIN gym_workouts w ON w.id=s.workout_id
            JOIN gym_exercises e ON e.id=s.exercise_id WHERE s.done=1 AND s.warmup=0 AND w.ended IS NOT NULL AND w.day>=?
            GROUP BY e.muscle ORDER BY n DESC""", ((t - timedelta(days=13)).isoformat(),)).fetchall()
        total = con.execute("SELECT COUNT(*) FROM gym_workouts WHERE ended IS NOT NULL").fetchone()[0]
    return {"week": {"start": ws.isoformat(), "count": len(this_week), "goal": goal, "volume": round(vol),
                     "days": [(ws + timedelta(days=i)).isoformat() in this_week for i in range(7)]},
            "streak_weeks": streak, "weeks": weeks, "total": total,
            "muscles_14d": [{"muscle": m["muscle"], "sets": m["n"]} for m in muscles]}


def recent_prs(days=14, limit=5):
    since = time.time() - days * 86400
    out = []
    with store.db() as con:
        for w in con.execute("SELECT id, day, prs FROM gym_workouts WHERE ended IS NOT NULL AND started>? ORDER BY started DESC", (since,)):
            for p in json.loads(w["prs"] or "[]"):
                out.append({**p, "day": w["day"]})
    return out[:limit]


# ---------------------------------------------------------------- body weight + Apple Health

def activity(days=30):
    since = (today() - timedelta(days=days)).isoformat()
    with store.db() as con:
        rows = [dict(r) for r in con.execute("SELECT * FROM gym_activity WHERE day>=? ORDER BY day", (since,))]
        wt = con.execute("SELECT day, weight FROM gym_activity WHERE weight IS NOT NULL ORDER BY day DESC LIMIT 1").fetchone()
        weights = [dict(r) for r in con.execute("SELECT day, weight FROM gym_activity WHERE weight IS NOT NULL AND day>=? ORDER BY day",
                                                ((today() - timedelta(days=365)).isoformat(),))]
    t = today().isoformat()
    td = next((r for r in rows if r["day"] == t), None)
    return {"today": td, "days": rows, "latest_weight": dict(wt) if wt else None, "weights": weights}


def _upsert_activity(con, day, vals):
    vals = {k: v for k, v in vals.items() if v is not None}
    if not vals:
        return
    cur = con.execute("SELECT 1 FROM gym_activity WHERE day=?", (day,)).fetchone()
    if cur:
        con.execute(f"UPDATE gym_activity SET {', '.join(f'{k}=?' for k in vals)}, updated=? WHERE day=?",
                    (*vals.values(), time.time(), day))
    else:
        con.execute(f"INSERT INTO gym_activity(day, {', '.join(vals)}, updated) VALUES (?, {', '.join('?' * len(vals))}, ?)",
                    (day, *vals.values(), time.time()))


def log_weight(weight, day=None):
    w = _num(weight)
    if not w or not 50 < w < 700:
        raise ValueError("Type your weight in pounds")
    with store.db() as con:
        _upsert_activity(con, day or today().isoformat(), {"weight": round(w, 1)})


def _parse_dt(v):
    """ISO 8601 from Shortcuts' Format Date, Health Auto Export's '2026-12-12 17:02:11 -0600', or epoch."""
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip()
    for fmt in ("%Y-%m-%d %H:%M:%S %z", "%Y-%m-%d %H:%M %z"):
        try:
            return datetime.strptime(s, fmt).timestamp()
        except ValueError:
            pass
    try:
        d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.replace(tzinfo=TZ)
        return d.timestamp()
    except ValueError:
        pass
    for fmt in ("%b %d, %Y at %I:%M %p", "%B %d, %Y at %I:%M %p", "%m/%d/%Y, %I:%M %p", "%m/%d/%y, %I:%M %p"):
        try:
            return datetime.strptime(s.replace(" ", " "), fmt).replace(tzinfo=TZ).timestamp()
        except ValueError:
            pass
    return None


def _day_from(v):
    if not v:
        return today().isoformat()
    m = re.match(r"(\d{4}-\d{2}-\d{2})", str(v))
    if m:
        return m.group(1)
    ts = _parse_dt(v)
    return _day_of(ts) if ts else today().isoformat()


HAE_METRICS = {   # Health Auto Export metric name -> (column, how to combine a day's samples)
    "step_count": ("steps", "sum"), "active_energy": ("active_kcal", "sum"), "apple_exercise_time": ("exercise_min", "sum"),
    "apple_stand_hour": ("stand_hours", "sum"), "weight_body_mass": ("weight", "last"), "resting_heart_rate": ("resting_hr", "last"),
}


def _health_workout(con, wk):
    start = _parse_dt(wk.get("start") or wk.get("startDate"))
    if not start:
        return False
    end = _parse_dt(wk.get("end") or wk.get("endDate"))
    minutes = _num(wk.get("minutes") or wk.get("duration_min"))
    if not end:
        dur = _num(wk.get("duration"))   # HAE: seconds
        end = start + (minutes * 60 if minutes else dur if dur else 0)
    kind = str(wk.get("type") or wk.get("name") or wk.get("workoutActivityType") or "Workout").strip()[:60]
    kcal = wk.get("kcal") or wk.get("active_kcal") or wk.get("activeEnergyBurned") or wk.get("activeEnergy")
    if isinstance(kcal, dict):
        kcal = (_num(kcal.get("qty")) or 0) / (4.184 if str(kcal.get("units", "")).lower() == "kj" else 1)
    kcal = _num(kcal)
    hr = wk.get("avg_hr") or wk.get("avgHeartRate") or wk.get("heartRateAvg")
    hr = _num(hr.get("qty") if isinstance(hr, dict) else hr)
    dist = wk.get("distance")
    dist = _num(dist.get("qty") if isinstance(dist, dict) else dist)
    uid = f"{kind}|{int(start // 60)}"
    # Same session already logged in the app? Attach Health's calories/HR to it instead of doubling it.
    near = con.execute("SELECT id FROM gym_workouts WHERE source='app' AND ended IS NOT NULL AND ABS(started-?)<5400 ORDER BY ABS(started-?) LIMIT 1",
                       (start, start)).fetchone()
    if near and re.search(r"strength|functional|training|core|hiit|cross", kind, re.I):
        con.execute("UPDATE gym_workouts SET kcal=COALESCE(?, kcal), avg_hr=COALESCE(?, avg_hr), health_type=? WHERE id=?",
                    (kcal, hr, kind, near["id"]))
        return True
    con.execute("""INSERT INTO gym_workouts(name, day, started, ended, source, health_uid, health_type, kcal, avg_hr, distance)
                   VALUES (?,?,?,?, 'health', ?,?,?,?,?)
                   ON CONFLICT(health_uid) DO UPDATE SET ended=excluded.ended, kcal=excluded.kcal, avg_hr=excluded.avg_hr, distance=excluded.distance""",
                (kind, _day_of(start), start, max(end, start + 60), uid, kind, kcal, hr, dist))
    return True


def _match_health(con, wid):
    """When the app workout is finished after Health already sent the Watch workout, merge them."""
    w = con.execute("SELECT started FROM gym_workouts WHERE id=?", (wid,)).fetchone()
    h = con.execute("""SELECT * FROM gym_workouts WHERE source='health' AND ABS(started-?)<5400
                       AND (health_type LIKE '%Strength%' OR health_type LIKE '%Functional%' OR health_type LIKE '%Training%')
                       ORDER BY ABS(started-?) LIMIT 1""", (w["started"], w["started"])).fetchone()
    if h:
        con.execute("UPDATE gym_workouts SET kcal=?, avg_hr=?, health_type=? WHERE id=?", (h["kcal"], h["avg_hr"], h["health_type"], wid))
        con.execute("DELETE FROM gym_workouts WHERE id=?", (h["id"],))


def ingest(b):
    """Takes either the iOS Shortcut's simple JSON or Health Auto Export's REST format."""
    got = {"days": 0, "workouts": 0}
    with store.db() as con:
        data = b.get("data") if isinstance(b.get("data"), dict) else None
        if data:   # Health Auto Export
            per_day = {}
            for m in data.get("metrics") or []:
                spec = HAE_METRICS.get(m.get("name"))
                if not spec:
                    continue
                col, how = spec
                unit = str(m.get("units", "")).lower()
                for p in m.get("data") or []:
                    q = _num(p.get("qty") if "qty" in p else p.get("Avg"))
                    if q is None:
                        continue
                    if col == "weight" and unit.startswith("kg"):
                        q = q * 2.20462
                    if col == "active_kcal" and unit == "kj":
                        q = q / 4.184
                    d = per_day.setdefault(_day_from(p.get("date")), {})
                    d[col] = (d.get(col) or 0) + q if how == "sum" else q
            for day, vals in per_day.items():
                if "steps" in vals:
                    vals["steps"] = int(round(vals["steps"]))
                if "weight" in vals:
                    vals["weight"] = round(vals["weight"], 1)
                _upsert_activity(con, day, vals)
                got["days"] += 1
            for wk in data.get("workouts") or []:
                got["workouts"] += _health_workout(con, wk)
        else:      # Shortcut: one day at a time
            entries = b.get("days") if isinstance(b.get("days"), list) else [b]
            for e in entries:
                day = _day_from(e.get("date") or e.get("day"))
                w = _num(e.get("weight"))
                if w and str(e.get("weight_unit", "lb")).lower().startswith("kg"):
                    w *= 2.20462
                vals = {"steps": _num(e.get("steps"), int), "active_kcal": _num(e.get("active_kcal") or e.get("active_energy")),
                        "exercise_min": _num(e.get("exercise_min") or e.get("exercise_minutes")),
                        "stand_hours": _num(e.get("stand_hours")), "resting_hr": _num(e.get("resting_hr")),
                        "sleep_hours": _num(e.get("sleep_hours")), "weight": round(w, 1) if w else None}
                if any(v is not None for v in vals.values()):
                    _upsert_activity(con, day, vals)
                    got["days"] += 1
                wks = e.get("workouts") or []
                if isinstance(wks, dict):
                    wks = [wks]
                for wk in wks:
                    if isinstance(wk, dict):
                        got["workouts"] += _health_workout(con, wk)
    store.put("gym_last_ingest", time.time())
    return {"ok": True, **got}


# ---------------------------------------------------------------- summary for the Today tile

def summary():
    t = today().isoformat()
    with store.db() as con:
        cur = con.execute("SELECT id FROM gym_workouts WHERE ended IS NULL ORDER BY started DESC LIMIT 1").fetchone()
        cur = _workout(con, cur["id"], with_prev=False) if cur else None
        done = [_workout(con, r["id"], with_prev=False) for r in
                con.execute("SELECT id FROM gym_workouts WHERE ended IS NOT NULL AND day=? ORDER BY started", (t,))]
        last = con.execute("SELECT id FROM gym_workouts WHERE ended IS NOT NULL AND day<? ORDER BY started DESC LIMIT 1", (t,)).fetchone()
        last = _workout(con, last["id"], with_prev=False) if last else None
        since = (today() - timedelta(days=60)).isoformat()
        wdays = [r[0] for r in con.execute("SELECT DISTINCT day FROM gym_workouts WHERE ended IS NOT NULL AND day>=? ORDER BY day", (since,))]
    slim = lambda w: w and {"id": w["id"], "name": w["name"], "day": w["day"], "started": w["started"], "minutes": w.get("minutes"),
                            "sets": w["sets_done"], "volume": w["volume"], "source": w["source"], "kcal": w["kcal"],
                            "prs": len(w["prs"]), "health_type": w["health_type"]}
    nxt = next_routine()
    act = activity(7)
    return {"in_progress": cur and {**slim(cur), "exercises": len(cur["exercises"])},
            "done_today": [slim(w) for w in done], "last": slim(last),
            "next": nxt and {"id": nxt["id"], "name": nxt["name"], "exercises": [i["name"] for i in nxt["items"]], "last": nxt["last"]},
            "has_routines": bool(nxt), **stats(), "prs": recent_prs(), "activity": act["today"],
            "latest_weight": act["latest_weight"], "settings": settings(), "last_ingest": store.get("gym_last_ingest"),
            "workout_days": wdays}
