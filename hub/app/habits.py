"""Habits: daily or X-per-week check-offs with streaks, stored in the hub's SQLite.

A habit with source "gym" is checked automatically from the gym app's workout days.
"""
import json
import time
from datetime import date, timedelta

from . import store
from .daily import today

SCHEMA = """
CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL DEFAULT '',
  weekdays TEXT NOT NULL DEFAULT '[]',   -- scheduled days [0..6], 0 = Monday; empty = every day
  per_week INTEGER,                      -- set = goal is N times a week on any days (weekdays ignored)
  target INTEGER NOT NULL DEFAULT 1,     -- check-offs per day to count (e.g. 8 glasses of water)
  source TEXT NOT NULL DEFAULT '',       -- '' manual | 'gym'
  sort INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, created REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS habit_log (
  habit_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 1, auto INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (habit_id, day)
);
"""

STARTERS = [
    {"name": "Read my Bible", "icon": "book"},
    {"name": "Pray", "icon": "star"},
    {"name": "Work out", "icon": "dumbbell", "per_week": 4, "source": "gym"},
    {"name": "Drink water", "icon": "drop", "target": 8},
    {"name": "Read 10 pages", "icon": "book"},
    {"name": "Phone out of bed", "icon": "night"},
]


def init():
    with store.db() as con:
        con.executescript(SCHEMA)


def _row(r) -> dict:
    h = dict(r)
    h["weekdays"] = json.loads(h["weekdays"] or "[]")
    return h


def _clean(b: dict) -> dict:
    name = str(b.get("name") or "").strip()
    if not name:
        raise ValueError("Give the habit a name")
    wd = sorted({int(x) for x in (b.get("weekdays") or []) if 0 <= int(x) <= 6})
    pw = b.get("per_week")
    pw = int(pw) if pw not in (None, "", 0, "0") else None
    if pw is not None and not 1 <= pw <= 7:
        raise ValueError("Times a week has to be 1 to 7")
    target = max(1, min(50, int(b.get("target") or 1)))
    src = b.get("source") or ""
    if src not in ("", "gym"):
        raise ValueError("Unknown source")
    return {"name": name[:80], "icon": str(b.get("icon") or "")[:20], "weekdays": json.dumps(wd if pw is None else []),
            "per_week": pw, "target": target, "source": src}


def save(b: dict, hid: int | None = None) -> int:
    v = _clean(b)
    with store.db() as con:
        if hid:
            if not con.execute("SELECT 1 FROM habits WHERE id=?", (hid,)).fetchone():
                raise ValueError("Habit not found")
            con.execute("UPDATE habits SET name=?,icon=?,weekdays=?,per_week=?,target=?,source=? WHERE id=?", (*v.values(), hid))
            return hid
        n = con.execute("SELECT COALESCE(MAX(sort),0)+1 FROM habits").fetchone()[0]
        return con.execute("INSERT INTO habits(name,icon,weekdays,per_week,target,source,sort,created) VALUES(?,?,?,?,?,?,?,?)",
                           (*v.values(), n, time.time())).lastrowid


def archive(hid: int, on=True):
    with store.db() as con:
        con.execute("UPDATE habits SET archived=? WHERE id=?", (1 if on else 0, hid))


def delete(hid: int):
    with store.db() as con:
        con.execute("DELETE FROM habit_log WHERE habit_id=?", (hid,))
        con.execute("DELETE FROM habits WHERE id=?", (hid,))


def move(hid: int, step: int):
    with store.db() as con:
        ids = [r[0] for r in con.execute("SELECT id FROM habits WHERE archived=0 ORDER BY sort, id")]
        if hid not in ids:
            return
        i = ids.index(hid)
        j = max(0, min(len(ids) - 1, i + step))
        ids.insert(j, ids.pop(i))
        con.executemany("UPDATE habits SET sort=? WHERE id=?", [(n, x) for n, x in enumerate(ids)])


def check(hid: int, day: str | None = None, count: int | None = None, toggle=False):
    """Set a day's count. toggle: 0 <-> target. count: exact value (0 clears)."""
    d = date.fromisoformat(day) if day else today()
    if d > today():
        raise ValueError("Can't check off a future day")
    with store.db() as con:
        h = con.execute("SELECT * FROM habits WHERE id=?", (hid,)).fetchone()
        if not h:
            raise ValueError("Habit not found")
        cur = con.execute("SELECT count FROM habit_log WHERE habit_id=? AND day=?", (hid, d.isoformat())).fetchone()
        cur = cur[0] if cur else 0
        if toggle:
            n = 0 if cur >= h["target"] else h["target"]
        elif count is None:
            n = cur + 1
        else:
            n = max(0, int(count))
        if n <= 0:
            con.execute("DELETE FROM habit_log WHERE habit_id=? AND day=?", (hid, d.isoformat()))
        else:
            con.execute("INSERT INTO habit_log(habit_id,day,count,auto) VALUES(?,?,?,0) "
                        "ON CONFLICT(habit_id,day) DO UPDATE SET count=excluded.count, auto=0", (hid, d.isoformat(), n))
    return n


def sync_auto(source: str, days: list[str]):
    """Mark days from another app (gym workout days). Never overrides a manual entry."""
    days = sorted({x[:10] for x in days if x})
    if not days:
        return 0
    with store.db() as con:
        hs = con.execute("SELECT id, target FROM habits WHERE source=? AND archived=0", (source,)).fetchall()
        n = 0
        for h in hs:
            for d in days:
                n += con.execute("INSERT OR IGNORE INTO habit_log(habit_id,day,count,auto) VALUES(?,?,?,1)",
                                 (h["id"], d, h["target"])).rowcount
        return n


def _scheduled(h, d: date) -> bool:
    return h["per_week"] is not None or not h["weekdays"] or d.weekday() in h["weekdays"]


def _stats(h: dict, log: dict, t: date) -> dict:
    done = lambda d: log.get(d.isoformat(), 0) >= h["target"]
    created = date.fromtimestamp(h["created"])
    first = min([created] + [date.fromisoformat(k) for k in log])
    if h["per_week"]:
        def wk_hits(monday):
            return sum(done(monday + timedelta(i)) for i in range(7) if monday + timedelta(i) <= t)
        monday = t - timedelta(t.weekday())
        this_week = wk_hits(monday)
        streak, best, run, m = 0, 0, 0, monday - timedelta(7)
        # this week counts once it's met; an unfinished week doesn't break the streak yet
        cur_run_open = True
        while m >= first - timedelta(first.weekday()):
            if wk_hits(m) >= h["per_week"]:
                run += 1
            else:
                if cur_run_open:
                    streak, cur_run_open = run, False
                best, run = max(best, run), 0
            m -= timedelta(7)
        if cur_run_open:
            streak = run
        best = max(best, run)
        if this_week >= h["per_week"]:
            streak += 1
            best = max(best, streak)
        unit = "week"
        progress = {"done": this_week, "goal": h["per_week"]}
    else:
        streak, d = 0, t
        if not done(t):
            d = t - timedelta(1)        # today not done yet doesn't break it
        while d >= first:
            if _scheduled(h, d):
                if not done(d):
                    break
                streak += 1
            d -= timedelta(1)
        best, run, d = 0, 0, first
        while d <= t:
            if _scheduled(h, d):
                run = run + 1 if done(d) else (run if d == t else 0)
                best = max(best, run)
            d += timedelta(1)
        unit = "day"
        progress = None
    sched = [t - timedelta(i) for i in range(30) if t - timedelta(i) >= created and _scheduled(h, t - timedelta(i))]
    if h["per_week"]:
        rate = round(100 * min(1, sum(done(x) for x in sched) / max(1, h["per_week"] * max(1, len(sched)) / 7))) if sched else 0
    else:
        rate = round(100 * sum(done(x) for x in sched) / len(sched)) if sched else 0
    week = []
    for i in range(6, -1, -1):
        d = t - timedelta(i)
        week.append({"day": d.isoformat(), "count": log.get(d.isoformat(), 0), "done": done(d),
                     "due": _scheduled(h, d) and not h["per_week"], "auto": d.isoformat() in h.get("_auto", set())})
    return {"streak": streak, "best": best, "unit": unit, "rate30": rate, "week": week, "progress": progress,
            "today": log.get(t.isoformat(), 0), "done_today": done(t), "due_today": _scheduled(h, t)}


def listing(include_archived=False) -> list[dict]:
    t = today()
    with store.db() as con:
        rows = con.execute("SELECT * FROM habits " + ("" if include_archived else "WHERE archived=0 ") + "ORDER BY archived, sort, id").fetchall()
        out = []
        for r in rows:
            h = _row(r)
            logs = con.execute("SELECT day, count, auto FROM habit_log WHERE habit_id=? AND day>=?",
                               (h["id"], (t - timedelta(400)).isoformat())).fetchall()
            h["_auto"] = {x["day"] for x in logs if x["auto"]}
            h.update(_stats(h, {x["day"]: x["count"] for x in logs}, t))
            h.pop("_auto")
            out.append(h)
    return out


def summary() -> dict:
    hs = listing()
    due = [h for h in hs if h["due_today"] and not (h["per_week"] and h["progress"]["done"] >= h["per_week"])]
    return {"habits": hs, "due": len(due), "done": sum(1 for h in due if h["done_today"])}


def add_starters() -> int:
    with store.db() as con:
        have = {r[0].lower() for r in con.execute("SELECT name FROM habits")}
    n = 0
    for s in STARTERS:
        if s["name"].lower() not in have:
            save(s)
            n += 1
    return n
