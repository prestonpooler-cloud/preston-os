"""Daily: to-dos, routines (recurring tasks) and vehicle maintenance, stored in the hub's own SQLite.

Due logic in one place so the Daily tab, the Today tile and the Home Assistant reminders agree.
"""
import calendar
import json
import os
import time
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from . import store

TZ = ZoneInfo(os.environ.get("TZ") or "America/Chicago")
AREAS = ["Personal", "Home", "Tri Turf", "Media", "Church"]

SCHEMA = """
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT 'Personal',
  due TEXT, due_time TEXT, starred INTEGER NOT NULL DEFAULT 0, done_at REAL, created REAL NOT NULL,
  reminded TEXT
);
CREATE TABLE IF NOT EXISTS routines (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT 'Home',
  every INTEGER NOT NULL DEFAULT 1, unit TEXT NOT NULL DEFAULT 'week',   -- day | week | month | year | dates
  weekdays TEXT NOT NULL DEFAULT '[]',     -- for unit=week: [0..6], 0 = Monday
  dates TEXT NOT NULL DEFAULT '[]',        -- for unit=dates: [[month, day], ...] e.g. estimated taxes
  from_done INTEGER NOT NULL DEFAULT 0,    -- 1 = next one counts from when you did it (filters), 0 = fixed schedule
  next_due TEXT NOT NULL, lead_days INTEGER NOT NULL DEFAULT 0, remind INTEGER NOT NULL DEFAULT 1,
  last_done TEXT, paused INTEGER NOT NULL DEFAULT 0, created REAL NOT NULL, reminded TEXT
);
CREATE TABLE IF NOT EXISTS routine_log (id INTEGER PRIMARY KEY, routine_id INTEGER NOT NULL, due TEXT, done TEXT NOT NULL, skipped INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, year TEXT NOT NULL DEFAULT '', make TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS odometer (id INTEGER PRIMARY KEY, vehicle_id INTEGER NOT NULL, day TEXT NOT NULL, miles INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS service_items (
  id INTEGER PRIMARY KEY, vehicle_id INTEGER NOT NULL, name TEXT NOT NULL,
  every_miles INTEGER, every_months INTEGER, last_miles INTEGER, last_day TEXT, notes TEXT NOT NULL DEFAULT '',
  reminded TEXT
);
CREATE TABLE IF NOT EXISTS service_log (
  id INTEGER PRIMARY KEY, vehicle_id INTEGER NOT NULL, item_id INTEGER, name TEXT NOT NULL, day TEXT NOT NULL,
  miles INTEGER, cost REAL, shop TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT ''
);
"""

# Starting points only. Every interval is editable, and the owner's manual wins.
VEHICLE_PRESET = [
    ("Oil & filter", 5000, 6), ("Tire rotation", 5000, 6), ("Engine air filter", 20000, 24),
    ("Cabin air filter", 15000, 12), ("Brake inspection", 10000, 12), ("Wiper blades", None, 12),
    ("Front & rear diff fluid", 30000, None), ("Transfer case fluid", 30000, None),
    ("Brake fluid", None, 36), ("Coolant", 100000, 60), ("Spark plugs", 100000, None),
    ("Tag renewal", None, 12),
]

STARTERS = {
    "home": {
        "label": "Home upkeep",
        "items": [
            {"title": "Change HVAC filter", "every": 3, "unit": "month", "from_done": 1, "area": "Home"},
            {"title": "Test smoke & CO detectors", "every": 1, "unit": "month", "area": "Home"},
            {"title": "Change fridge water filter", "every": 6, "unit": "month", "from_done": 1, "area": "Home"},
            {"title": "Clean gutters", "every": 6, "unit": "month", "area": "Home"},
            {"title": "Clean dryer vent", "every": 1, "unit": "year", "from_done": 1, "area": "Home"},
            {"title": "Replace smoke detector batteries", "every": 1, "unit": "year", "area": "Home"},
            {"title": "Flush water heater", "every": 1, "unit": "year", "from_done": 1, "area": "Home"},
        ],
    },
    "money": {
        "label": "Money & taxes",
        "items": [
            {"title": "Pay quarterly estimated taxes", "unit": "dates", "dates": [[1, 15], [4, 15], [6, 15], [9, 15]],
             "lead_days": 7, "area": "Personal", "notes": "IRS 1040-ES. Pull the numbers from the budget app first."},
            {"title": "Review the budget", "every": 1, "unit": "week", "weekdays": [6], "area": "Personal"},
            {"title": "Check credit report", "every": 4, "unit": "month", "area": "Personal"},
            {"title": "File taxes", "unit": "dates", "dates": [[4, 15]], "lead_days": 30, "area": "Personal"},
        ],
    },
    "business": {
        "label": "Media business",
        "items": [
            {"title": "Back up photo drives to the NAS", "every": 1, "unit": "week", "weekdays": [6], "area": "Media"},
            {"title": "Send unpaid invoice reminders", "every": 1, "unit": "week", "weekdays": [0], "area": "Media"},
            {"title": "Clean camera sensors", "every": 3, "unit": "month", "from_done": 1, "area": "Media"},
        ],
    },
}


def init():
    with store.db() as con:
        con.executescript(SCHEMA)


def today() -> date:
    return datetime.now(TZ).date()


def now_local() -> datetime:
    return datetime.now(TZ)


def _d(s):
    return date.fromisoformat(s[:10]) if s else None


def add_months(d: date, n: int) -> date:
    m = d.month - 1 + n
    y, m = d.year + m // 12, m % 12 + 1
    return date(y, m, min(d.day, calendar.monthrange(y, m)[1]))


# ---------------------------------------------------------------- routines

def next_after(r: dict, base: date, strictly_after: date | None = None) -> date:
    """Next due date for a routine, counting from base (the old due date, or the day you did it)."""
    unit, every = r["unit"], max(1, int(r.get("every") or 1))
    after = strictly_after or base
    if unit == "dates":
        pairs = sorted(tuple(p) for p in (r.get("dates") or [])) or [(1, 1)]
        for y in (after.year, after.year + 1):
            for m, d in pairs:
                c = date(y, m, min(d, calendar.monthrange(y, m)[1]))
                if c > after:
                    return c
    if unit == "day":
        return base + timedelta(days=every)
    if unit == "week":
        wd = sorted(set(r.get("weekdays") or []))
        if not wd:
            return base + timedelta(weeks=every)
        # rest of this week first, then the first matching day `every` weeks later (weeks start Monday)
        for wday in wd:
            if wday > base.weekday():
                return base + timedelta(days=wday - base.weekday())
        monday = base - timedelta(days=base.weekday())
        return monday + timedelta(weeks=every, days=wd[0])
    if unit == "month":
        return add_months(base, every)
    if unit == "year":
        return add_months(base, 12 * every)
    return base + timedelta(days=7)


def first_due(r: dict, start: date | None = None) -> date:
    """When a brand new routine is first due (today counts)."""
    t = start or today()
    if r["unit"] == "dates":
        return next_after(r, t - timedelta(days=1))
    if r["unit"] == "week" and r.get("weekdays"):
        for i in range(7):
            if (t + timedelta(days=i)).weekday() in r["weekdays"]:
                return t + timedelta(days=i)
    return t


def describe(r: dict) -> str:
    unit, every = r["unit"], int(r.get("every") or 1)
    if unit == "dates":
        return "On " + ", ".join(date(2001, m, d).strftime("%b %-d") for m, d in sorted(tuple(p) for p in r.get("dates") or []))
    names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    if unit == "week" and r.get("weekdays"):
        days = ", ".join(names[i] for i in sorted(r["weekdays"]))
        if len(r["weekdays"]) == 7:
            days = "day"
        return f"Every {days}" if every == 1 else f"Every {every} weeks on {days}"
    label = {"day": "day", "week": "week", "month": "month", "year": "year"}[unit]
    s = f"Every {label}" if every == 1 else f"Every {every} {label}s"
    return s + (" after it's done" if r.get("from_done") else "")


def _routine(row) -> dict:
    r = dict(row)
    r["weekdays"] = json.loads(r["weekdays"] or "[]")
    r["dates"] = json.loads(r["dates"] or "[]")
    r["schedule"] = describe(r)
    t = today()
    due = _d(r["next_due"])
    r["days"] = (due - t).days
    r["status"] = "paused" if r["paused"] else "overdue" if due < t else "today" if due == t else \
        "soon" if (due - t).days <= max(r["lead_days"], 0) else "later"
    return r


def list_routines():
    with store.db() as con:
        return [_routine(x) for x in con.execute("SELECT * FROM routines ORDER BY next_due, title")]


def save_routine(b: dict, rid: int | None = None):
    r = {
        "title": str(b.get("title", "")).strip()[:200], "notes": str(b.get("notes", ""))[:2000],
        "area": str(b.get("area") or "Home")[:40], "every": max(1, min(365, int(b.get("every") or 1))),
        "unit": b.get("unit") if b.get("unit") in ("day", "week", "month", "year", "dates") else "week",
        "weekdays": [int(x) for x in b.get("weekdays") or [] if 0 <= int(x) <= 6],
        "dates": [[int(m), int(d)] for m, d in b.get("dates") or [] if 1 <= int(m) <= 12 and 1 <= int(d) <= 31],
        "from_done": 1 if b.get("from_done") else 0, "lead_days": max(0, min(90, int(b.get("lead_days") or 0))),
        "remind": 0 if b.get("remind") is False else 1,
    }
    if not r["title"]:
        raise ValueError("Give it a name")
    if r["unit"] == "dates" and not r["dates"]:
        raise ValueError("Add at least one date")
    nd = b.get("next_due")
    with store.db() as con:
        if rid:
            old = con.execute("SELECT * FROM routines WHERE id=?", (rid,)).fetchone()
            if not old:
                raise KeyError(rid)
            changed = any(json.dumps(r[k]) != json.dumps(json.loads(old[k]) if k in ("weekdays", "dates") else old[k])
                          for k in ("unit", "every", "weekdays", "dates"))
            next_due = nd or (first_due(r).isoformat() if changed else old["next_due"])
            con.execute("""UPDATE routines SET title=?, notes=?, area=?, every=?, unit=?, weekdays=?, dates=?, from_done=?,
                           lead_days=?, remind=?, next_due=?, reminded=NULL WHERE id=?""",
                        (r["title"], r["notes"], r["area"], r["every"], r["unit"], json.dumps(r["weekdays"]),
                         json.dumps(r["dates"]), r["from_done"], r["lead_days"], r["remind"], next_due, rid))
        else:
            next_due = nd or first_due(r).isoformat()
            cur = con.execute("""INSERT INTO routines(title, notes, area, every, unit, weekdays, dates, from_done, lead_days,
                                 remind, next_due, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                              (r["title"], r["notes"], r["area"], r["every"], r["unit"], json.dumps(r["weekdays"]),
                               json.dumps(r["dates"]), r["from_done"], r["lead_days"], r["remind"], next_due, time.time()))
            rid = cur.lastrowid
    return rid


def complete_routine(rid: int, skip=False):
    t = today()
    with store.db() as con:
        row = con.execute("SELECT * FROM routines WHERE id=?", (rid,)).fetchone()
        if not row:
            raise KeyError(rid)
        r = _routine(row)
        due = _d(r["next_due"])
        if r["from_done"] and not skip:
            nxt = next_after(r, t)
        else:
            nxt = next_after(r, due)
            while nxt <= t and r["unit"] != "dates":   # caught up after a long gap: don't stack old ones
                nxt = next_after(r, nxt)
            if r["unit"] == "dates" and nxt <= t:
                nxt = next_after(r, t)
        con.execute("INSERT INTO routine_log(routine_id, due, done, skipped) VALUES (?,?,?,?)",
                    (rid, r["next_due"], t.isoformat(), 1 if skip else 0))
        con.execute("UPDATE routines SET next_due=?, last_done=COALESCE(?, last_done), reminded=NULL WHERE id=?",
                    (nxt.isoformat(), None if skip else t.isoformat(), rid))
        return {"prev_due": r["next_due"], "next_due": nxt.isoformat(), "prev_last": row["last_done"]}


def undo_routine(rid: int, prev_due: str, prev_last: str | None):
    with store.db() as con:
        con.execute("UPDATE routines SET next_due=?, last_done=? WHERE id=?", (prev_due, prev_last, rid))
        con.execute("DELETE FROM routine_log WHERE id=(SELECT MAX(id) FROM routine_log WHERE routine_id=?)", (rid,))


def delete_routine(rid: int):
    with store.db() as con:
        con.execute("DELETE FROM routines WHERE id=?", (rid,))
        con.execute("DELETE FROM routine_log WHERE routine_id=?", (rid,))


def add_starter(key: str):
    pack = STARTERS.get(key)
    if not pack:
        raise KeyError(key)
    with store.db() as con:
        have = {r["title"].lower() for r in con.execute("SELECT title FROM routines")}
    # Spread the first due dates out so a starter pack doesn't dump everything on today.
    # Each one is editable, so set the real date when you know when it was last done.
    n = 0
    for it in pack["items"]:
        if it["title"].lower() not in have:
            item = dict(it)
            if item["unit"] in ("month", "year"):
                item["next_due"] = (today() + timedelta(days=3 + 4 * n)).isoformat()
            save_routine(item)
            n += 1
    return n


# ---------------------------------------------------------------- tasks

def _task(row) -> dict:
    t = dict(row)
    d = _d(t["due"])
    td = today()
    t["done"] = bool(t["done_at"])
    t["days"] = (d - td).days if d else None
    t["status"] = "done" if t["done"] else "none" if not d else "overdue" if d < td else "today" if d == td else \
        "soon" if (d - td).days <= 2 else "later"
    return t


def list_tasks(include_done_days=1):
    cutoff = time.time() - include_done_days * 86400
    with store.db() as con:
        rows = con.execute("SELECT * FROM tasks WHERE done_at IS NULL OR done_at > ? "
                           "ORDER BY done_at IS NOT NULL, due IS NULL, due, due_time IS NULL, due_time, starred DESC, id",
                           (cutoff,)).fetchall()
    return [_task(r) for r in rows]


def save_task(b: dict, tid: int | None = None):
    title = str(b.get("title", "")).strip()[:300]
    if not title:
        raise ValueError("Type a task first")
    due = b.get("due") or None
    if due:
        due = date.fromisoformat(str(due)[:10]).isoformat()
    tm = b.get("due_time") or None
    if tm:
        h, m = str(tm)[:5].split(":")
        tm = f"{int(h):02d}:{int(m):02d}"
    vals = (title, str(b.get("notes", ""))[:4000], str(b.get("area") or "Personal")[:40], due, tm, 1 if b.get("starred") else 0)
    with store.db() as con:
        if tid:
            con.execute("UPDATE tasks SET title=?, notes=?, area=?, due=?, due_time=?, starred=?, reminded=NULL WHERE id=?", (*vals, tid))
        else:
            tid = con.execute("INSERT INTO tasks(title, notes, area, due, due_time, starred, created) VALUES (?,?,?,?,?,?,?)",
                              (*vals, time.time())).lastrowid
    return tid


def set_task_done(tid: int, done: bool):
    with store.db() as con:
        con.execute("UPDATE tasks SET done_at=? WHERE id=?", (time.time() if done else None, tid))


def delete_task(tid: int):
    with store.db() as con:
        con.execute("DELETE FROM tasks WHERE id=?", (tid,))


def clear_done():
    with store.db() as con:
        con.execute("DELETE FROM tasks WHERE done_at IS NOT NULL")


# ---------------------------------------------------------------- vehicles

def _miles_per_day(logs):
    """Average daily miles from odometer logs over roughly the last 120 days (needs two readings)."""
    if len(logs) < 2:
        return None
    last = logs[-1]
    first = next((x for x in logs if (_d(last["day"]) - _d(x["day"])).days <= 120), logs[0])
    if first is last:
        first = logs[-2]
    days = (_d(last["day"]) - _d(first["day"])).days
    if days <= 0 or last["miles"] <= first["miles"]:
        return None
    return (last["miles"] - first["miles"]) / days


def _item_status(it: dict, odo: int | None, mpd: float | None, soon_miles=500, soon_days=30):
    t = today()
    due_miles = (it["last_miles"] + it["every_miles"]) if it["every_miles"] and it["last_miles"] is not None else None
    due_day = add_months(_d(it["last_day"]), it["every_months"]) if it["every_months"] and it["last_day"] else None
    miles_left = (due_miles - odo) if due_miles is not None and odo is not None else None
    days_left = (due_day - t).days if due_day else None
    est = None
    if miles_left is not None and mpd:
        est = t + timedelta(days=max(0, round(miles_left / mpd)))
    if (due_miles is None and due_day is None):
        status = "unset"
    elif (miles_left is not None and miles_left <= 0) or (days_left is not None and days_left <= 0):
        status = "overdue"
    elif (miles_left is not None and miles_left <= soon_miles) or (days_left is not None and days_left <= soon_days) \
            or (est and (est - t).days <= soon_days):
        status = "soon"
    else:
        status = "ok"
    # how far through the interval we are, for the progress bar
    parts = []
    if it["every_miles"] and miles_left is not None:
        parts.append(1 - miles_left / it["every_miles"])
    if it["every_months"] and days_left is not None:
        parts.append(1 - days_left / max(1, (due_day - _d(it["last_day"])).days))
    pct = max(0, min(100, round(max(parts) * 100))) if parts else 0
    return {**it, "due_miles": due_miles, "due_day": due_day and due_day.isoformat(), "miles_left": miles_left,
            "days_left": days_left, "est_day": est and est.isoformat(), "status": status, "pct": pct}


def vehicle(vid: int):
    with store.db() as con:
        v = con.execute("SELECT * FROM vehicles WHERE id=?", (vid,)).fetchone()
        if not v:
            return None
        v = dict(v)
        logs = [dict(x) for x in con.execute("SELECT * FROM odometer WHERE vehicle_id=? ORDER BY day, miles", (vid,))]
        items = [dict(x) for x in con.execute("SELECT * FROM service_items WHERE vehicle_id=? ORDER BY id", (vid,))]
        history = [dict(x) for x in con.execute("SELECT * FROM service_log WHERE vehicle_id=? ORDER BY day DESC, id DESC LIMIT 60", (vid,))]
    odo = max((x["miles"] for x in logs), default=None)
    mpd = _miles_per_day(logs)
    order = {"overdue": 0, "soon": 1, "ok": 2, "unset": 3}
    its = sorted((_item_status(i, odo, mpd) for i in items),
                 key=lambda x: (order[x["status"]], x["miles_left"] if x["miles_left"] is not None else 1e9, x["days_left"] or 1e9))
    v.update(odometer=odo, odo_day=logs[-1]["day"] if logs else None, miles_per_day=mpd and round(mpd, 1),
             items=its, history=history, logs=logs[-12:][::-1])
    return v


def list_vehicles():
    with store.db() as con:
        ids = [r["id"] for r in con.execute("SELECT id FROM vehicles ORDER BY id")]
    return [vehicle(i) for i in ids]


def save_vehicle(b: dict, vid: int | None = None):
    vals = tuple(str(b.get(k) or "").strip()[:80] for k in ("name", "year", "make", "model", "notes"))
    if not vals[0]:
        raise ValueError("Give it a name")
    with store.db() as con:
        if vid:
            con.execute("UPDATE vehicles SET name=?, year=?, make=?, model=?, notes=? WHERE id=?", (*vals, vid))
            return vid
        vid = con.execute("INSERT INTO vehicles(name, year, make, model, notes, created) VALUES (?,?,?,?,?,?)",
                          (*vals, time.time())).lastrowid
    miles = b.get("odometer")
    if miles not in (None, ""):
        log_odometer(vid, int(miles))
    if b.get("preset", True):
        with store.db() as con:
            for name, mi, mo in VEHICLE_PRESET:
                con.execute("INSERT INTO service_items(vehicle_id, name, every_miles, every_months) VALUES (?,?,?,?)",
                            (vid, name, mi, mo))
    return vid


def delete_vehicle(vid: int):
    with store.db() as con:
        for t in ("odometer", "service_items", "service_log"):
            con.execute(f"DELETE FROM {t} WHERE vehicle_id=?", (vid,))
        con.execute("DELETE FROM vehicles WHERE id=?", (vid,))


def log_odometer(vid: int, miles: int, day: str | None = None):
    day = date.fromisoformat(day).isoformat() if day else today().isoformat()
    if miles < 0 or miles > 2_000_000:
        raise ValueError("That mileage doesn't look right")
    with store.db() as con:
        prev = con.execute("SELECT MAX(miles) m FROM odometer WHERE vehicle_id=? AND day<=?", (vid, day)).fetchone()["m"]
        if prev is not None and miles < prev:
            raise ValueError(f"Lower than the last reading ({prev:,} mi)")
        con.execute("DELETE FROM odometer WHERE vehicle_id=? AND day=?", (vid, day))
        con.execute("INSERT INTO odometer(vehicle_id, day, miles) VALUES (?,?,?)", (vid, day, miles))
        con.execute("UPDATE service_items SET reminded=NULL WHERE vehicle_id=?", (vid,))


def delete_odometer(log_id: int):
    with store.db() as con:
        con.execute("DELETE FROM odometer WHERE id=?", (log_id,))


def _int(v):
    return None if v in (None, "") else int(float(v))


def save_item(vid: int, b: dict, iid: int | None = None):
    name = str(b.get("name", "")).strip()[:80]
    if not name:
        raise ValueError("Give it a name")
    vals = (name, _int(b.get("every_miles")), _int(b.get("every_months")), _int(b.get("last_miles")),
            (b.get("last_day") or None), str(b.get("notes") or "")[:500])
    with store.db() as con:
        if iid:
            con.execute("UPDATE service_items SET name=?, every_miles=?, every_months=?, last_miles=?, last_day=?, notes=?, "
                        "reminded=NULL WHERE id=? AND vehicle_id=?", (*vals, iid, vid))
        else:
            iid = con.execute("INSERT INTO service_items(vehicle_id, name, every_miles, every_months, last_miles, last_day, notes) "
                              "VALUES (?,?,?,?,?,?,?)", (vid, *vals)).lastrowid
    return iid


def delete_item(iid: int):
    with store.db() as con:
        con.execute("DELETE FROM service_items WHERE id=?", (iid,))


def log_service(vid: int, b: dict):
    """Record work done. Marks every ticked item as done at that mileage/date and bumps the odometer."""
    day = date.fromisoformat(b.get("day") or today().isoformat()).isoformat()
    miles = _int(b.get("miles"))
    cost = float(b["cost"]) if b.get("cost") not in (None, "") else None
    ids = [int(x) for x in b.get("items") or []]
    with store.db() as con:
        names = {r["id"]: r["name"] for r in con.execute("SELECT id, name FROM service_items WHERE vehicle_id=?", (vid,))}
    extra = str(b.get("name") or "").strip()
    if not ids and not extra:
        raise ValueError("Pick what was done")
    if miles is not None:
        with store.db() as con:
            top = con.execute("SELECT MAX(miles) m FROM odometer WHERE vehicle_id=?", (vid,)).fetchone()["m"]
        if top is None or miles >= top:
            log_odometer(vid, miles, day)
    with store.db() as con:
        for n, iid in enumerate(ids):
            if iid not in names:
                continue
            con.execute("INSERT INTO service_log(vehicle_id, item_id, name, day, miles, cost, shop, notes) VALUES (?,?,?,?,?,?,?,?)",
                        (vid, iid, names[iid], day, miles, cost if n == 0 else None, str(b.get("shop") or "")[:80],
                         str(b.get("notes") or "")[:500]))
            con.execute("UPDATE service_items SET last_day=?, last_miles=COALESCE(?, last_miles), reminded=NULL WHERE id=?",
                        (day, miles, iid))
        if extra:
            con.execute("INSERT INTO service_log(vehicle_id, item_id, name, day, miles, cost, shop, notes) VALUES (?,?,?,?,?,?,?,?)",
                        (vid, None, extra[:80], day, miles, None if ids else cost, str(b.get("shop") or "")[:80],
                         str(b.get("notes") or "")[:500]))


def delete_service(log_id: int):
    with store.db() as con:
        con.execute("DELETE FROM service_log WHERE id=?", (log_id,))


# ---------------------------------------------------------------- summary for the Today screen + reminders

def summary():
    tasks = [t for t in list_tasks(0) if not t["done"]]
    due_tasks = [t for t in tasks if t["status"] in ("overdue", "today")]
    routines = [r for r in list_routines() if r["status"] in ("overdue", "today", "soon")]
    service = []
    for v in list_vehicles():
        for it in v["items"]:
            if it["status"] in ("overdue", "soon"):
                service.append({"vehicle_id": v["id"], "vehicle": v["name"], **{k: it[k] for k in
                                ("id", "name", "status", "miles_left", "days_left", "due_day", "est_day")}})
    return {
        "tasks": due_tasks, "upcoming": [t for t in tasks if t["status"] == "soon"][:5],
        "inbox": len([t for t in tasks if t["status"] == "none"]),
        "routines": routines, "service": service,
        "counts": {"tasks": len(due_tasks), "routines": len([r for r in routines if r["status"] in ("overdue", "today")]),
                   "service": len(service), "open": len(tasks)},
    }


def service_text(s):
    bits = []
    if s["miles_left"] is not None:
        bits.append(f"{abs(s['miles_left']):,} mi {'over' if s['miles_left'] < 0 else 'left'}")
    if s["days_left"] is not None and (s["miles_left"] is None or s["days_left"] <= 30):
        bits.append(f"{abs(s['days_left'])} days {'over' if s['days_left'] < 0 else 'left'}")
    return f"{s['vehicle']} {s['name'].lower()}: " + (", ".join(bits) or "due")
