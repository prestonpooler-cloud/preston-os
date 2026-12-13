"""Tri Turf data: content pieces (the board), publish slots per platform, shoots, campaigns, work tasks (IT and
marketing, with repeats), systems/accounts, the asset library, caption snippets and leads.

Every table is described once in SPEC; create/update/list/delete are generic so the API stays small."""
import json
import os
import re
import time
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from . import playbook as pb
from . import store

TZ = ZoneInfo(os.environ.get("TZ", "America/Chicago"))

# field type lists per table. text/date/int/num/json. Every table also gets id, created, updated.
SPEC = {
    "campaigns": {"text": ["name", "goal", "color", "kpi", "notes", "status"], "date": ["start", "end"],
                  "num": ["budget", "spent"], "req": ["name"]},
    "shoots": {"text": ["title", "time", "location", "customer", "release", "status", "notes", "media_path"],
               "date": ["day"], "json": ["shots", "gear"], "req": ["title", "day"]},
    "items": {"text": ["title", "kind", "stage", "pillar", "owner", "notes", "caption", "hashtags", "media_path", "posted_at"],
              "date": ["due"], "int": ["campaign_id", "shoot_id", "priority", "archived"],
              "json": ["products", "checklist", "links", "platforms"], "req": ["title"]},
    "posts": {"text": ["platform", "status", "url", "caption", "at", "posted_at"], "int": ["item_id"],
              "json": ["metrics"], "req": ["item_id", "platform"]},
    "tasks": {"text": ["title", "area", "status", "owner", "notes", "done_at"], "date": ["due"],
              "int": ["priority", "repeat_days", "item_id"], "req": ["title"]},
    "systems": {"text": ["name", "kind", "vendor", "url", "owner", "login_hint", "cycle", "notes", "status"],
                "date": ["renews"], "int": ["mfa"], "num": ["cost"], "req": ["name"]},
    "assets": {"text": ["name", "kind", "location", "tags", "license", "notes"], "date": ["expires"], "req": ["name"]},
    "snippets": {"text": ["kind", "name", "text"], "req": ["text"]},
    "leads": {"text": ["name", "contact", "city", "source", "product", "status", "notes"], "date": ["day"],
              "int": ["campaign_id", "item_id"], "num": ["value", "sqft"], "req": ["name"]},
    "orders": {"text": ["customer", "phone", "address", "city", "grass", "unit", "service", "status", "time", "crew", "notes", "paid_at"],
               "date": ["day"], "int": ["lead_id"], "num": ["qty", "sqft", "miles", "price", "deposit"], "req": ["customer"]},
}
ENUMS = {
    ("items", "kind"): set(pb.KINDS), ("items", "stage"): set(pb.STAGE_KEYS),
    ("posts", "platform"): set(pb.PLATFORM_KEYS), ("posts", "status"): {"planned", "scheduled", "posted", "skipped"},
    ("tasks", "status"): {k for k, _ in pb.TASK_STATUS}, ("leads", "status"): {k for k, _ in pb.LEAD_STATUS},
    ("shoots", "status"): {"planned", "shot", "cancelled"}, ("shoots", "release"): {"", "none", "pending", "signed"},
    ("campaigns", "status"): {"planned", "active", "done"},
    ("orders", "status"): {k for k, _ in pb.ORDER_STATUS}, ("orders", "service"): {k for k, _ in pb.SERVICES},
    ("orders", "unit"): {k for k, _ in pb.UNITS}, ("orders", "grass"): set(pb.GRASSES),
}
DEFAULTS = {
    ("items", "kind"): "post", ("items", "stage"): "idea", ("items", "priority"): 1, ("items", "archived"): 0,
    ("posts", "status"): "planned", ("tasks", "status"): "todo", ("tasks", "area"): "Marketing", ("tasks", "priority"): 1,
    ("shoots", "status"): "planned", ("campaigns", "status"): "planned", ("leads", "status"): "new",
    ("systems", "status"): "active", ("systems", "mfa"): 0,
    ("orders", "status"): "quote", ("orders", "service"): "delivery", ("orders", "unit"): "pallet", ("orders", "grass"): "Bermuda",
}
SQLT = {"text": "TEXT", "date": "TEXT", "int": "INTEGER", "num": "REAL", "json": "TEXT"}
REFS = {"items": [("posts", "item_id", "delete"), ("tasks", "item_id", "null"), ("leads", "item_id", "null")],
        "campaigns": [("items", "campaign_id", "null"), ("leads", "campaign_id", "null")],
        "shoots": [("items", "shoot_id", "null")], "leads": [("orders", "lead_id", "null")]}
WRITE_TABLES = set(SPEC)


def now_local() -> datetime:
    return datetime.now(TZ)


def today() -> date:
    return now_local().date()


def week_start(d: date | None = None) -> date:
    d = d or today()
    return d - timedelta(days=d.weekday())


def fields(t):
    s = SPEC[t]
    return {f: typ for typ in SQLT for f in s.get(typ, [])}


def init():
    with store.db() as con:
        for t in SPEC:
            con.execute(f"CREATE TABLE IF NOT EXISTS {t} (id INTEGER PRIMARY KEY, created REAL NOT NULL, updated REAL NOT NULL)")
            have = {r["name"] for r in con.execute(f"PRAGMA table_info({t})")}
            for f, typ in fields(t).items():
                if f not in have:
                    con.execute(f"ALTER TABLE {t} ADD COLUMN {f} {SQLT[typ]}")
        con.execute("CREATE INDEX IF NOT EXISTS posts_at ON posts(at)")
        con.execute("CREATE INDEX IF NOT EXISTS posts_item ON posts(item_id)")
        con.execute("CREATE INDEX IF NOT EXISTS items_stage ON items(stage)")
        con.execute("CREATE INDEX IF NOT EXISTS tasks_due ON tasks(status, due)")
        con.execute("CREATE INDEX IF NOT EXISTS orders_day ON orders(status, day)")
    if store.get("snippets_seeded") is None:
        for kind, name, text in pb.STARTER_SNIPPETS:
            save("snippets", {"kind": kind, "name": name, "text": text})
        store.put("snippets_seeded", True)


# ---------------------------------------------------------------- coercion

DAY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
AT_RE = re.compile(r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$")


def _coerce(t, f, typ, v):
    if v is None or (isinstance(v, str) and v.strip() == "" and typ != "json"):
        return None
    if typ == "text":
        v = str(v).strip()[:20000]
        if t == "posts" and f == "at" and not AT_RE.match(v):
            raise ValueError("Post time should look like 2027-04-01T09:00")
        return v
    if typ == "date":
        v = str(v).strip()[:10]
        if not DAY_RE.match(v):
            raise ValueError(f"{f} should be a date like 2027-04-01")
        date.fromisoformat(v)
        return v
    if typ == "int":
        if isinstance(v, bool):
            return int(v)
        try:
            return int(float(v))
        except (TypeError, ValueError):
            raise ValueError(f"{f} should be a number")
    if typ == "num":
        try:
            return round(float(str(v).replace(",", "").replace("$", "")), 2)
        except (TypeError, ValueError):
            raise ValueError(f"{f} should be a number")
    if typ == "json":
        if isinstance(v, str):
            try:
                v = json.loads(v) if v.strip() else None
            except json.JSONDecodeError:
                raise ValueError(f"{f} isn't valid")
        return json.dumps(v) if v is not None else None
    return v


def _row(t, r):
    if r is None:
        return None
    d = dict(r)
    for f, typ in fields(t).items():
        if typ == "json":
            try:
                d[f] = json.loads(d[f]) if d.get(f) else ([] if f != "metrics" else {})
            except (TypeError, json.JSONDecodeError):
                d[f] = []
    return d


def get(t, rid, con=None):
    if con is None:
        with store.db() as con:
            return get(t, rid, con)
    r = _row(t, con.execute(f"SELECT * FROM {t} WHERE id=?", (rid,)).fetchone())
    if not r:
        raise KeyError(rid)
    return r


def listing(t, where="1=1", args=(), order="id DESC", limit=1000):
    with store.db() as con:
        return [_row(t, r) for r in con.execute(f"SELECT * FROM {t} WHERE {where} ORDER BY {order} LIMIT ?", (*args, limit))]


# ---------------------------------------------------------------- save / delete with per-table rules

def save(t, data: dict, rid: int | None = None, user: dict | None = None):
    if t not in SPEC:
        raise KeyError(t)
    fs = fields(t)
    vals = {}
    for f, typ in fs.items():
        if f in data:
            v = _coerce(t, f, typ, data[f])
            if (t, f) in ENUMS and v is not None and v not in ENUMS[(t, f)]:
                raise ValueError(f"Unknown {f}: {v}")
            vals[f] = v
    with store.db() as con:
        old = get(t, rid, con) if rid else None
        if not rid:
            for (tt, f), dv in DEFAULTS.items():
                if tt == t and vals.get(f) is None:
                    vals[f] = dv
            _create_defaults(t, vals, con, user)
        merged = {**(old or {}), **{k: (json.loads(v) if fs[k] == "json" and v else v) for k, v in vals.items()}}
        for f in SPEC[t].get("req", []):
            if merged.get(f) in (None, ""):
                raise ValueError(f"{f.replace('_id', '').replace('_', ' ').capitalize()} is required")
        _before(t, vals, old, con)
        now = time.time()
        if rid:
            if vals:
                sets = ", ".join(f"{k}=?" for k in vals)
                con.execute(f"UPDATE {t} SET {sets}, updated=? WHERE id=?", (*vals.values(), now, rid))
        else:
            cols = ["created", "updated", *vals]
            cur = con.execute(f"INSERT INTO {t} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})",
                              (now, now, *vals.values()))
            rid = cur.lastrowid
        _after(t, rid, vals, old, con)
        return get(t, rid, con)


def _create_defaults(t, vals, con, user):
    if t == "items":
        kind = vals.get("kind") or "post"
        label, plats, checklist = pb.KINDS[kind]
        if vals.get("checklist") is None:
            vals["checklist"] = json.dumps([{"t": c, "done": False} for c in checklist])
        if vals.get("platforms") is None:
            vals["platforms"] = json.dumps(plats)
        if vals.get("owner") is None and user and user.get("id"):
            vals["owner"] = user.get("name") or user.get("username")
    if t == "shoots" and vals.get("gear") is None:
        gear = store.get("default_gear") or pb.DEFAULT_GEAR
        vals["gear"] = json.dumps([{"t": g, "done": False} for g in gear])
    if t == "posts":
        it = con.execute("SELECT 1 FROM items WHERE id=?", (vals.get("item_id"),)).fetchone()
        if not it:
            raise ValueError("That content piece doesn't exist")
    if t == "leads" and vals.get("day") is None:
        vals["day"] = today().isoformat()
    if t == "tasks" and vals.get("owner") is None and user and user.get("id"):
        vals["owner"] = user.get("name") or user.get("username")


def _before(t, vals, old, con):
    stamp = now_local().strftime("%Y-%m-%dT%H:%M")
    if t == "items" and vals.get("stage") == "posted" and not (old or {}).get("posted_at"):
        vals["posted_at"] = stamp
    if t == "items" and "stage" in vals and vals["stage"] != "posted" and old and old.get("stage") == "posted":
        vals["posted_at"] = None
    if t == "posts":
        if vals.get("status") == "posted" and not (old or {}).get("posted_at"):
            vals["posted_at"] = stamp
            if not (old or {}).get("at") and not vals.get("at"):
                vals["at"] = stamp
        elif "status" in vals and vals["status"] != "posted":
            vals["posted_at"] = None
    if t == "orders":
        if vals.get("status") == "paid" and not (old or {}).get("paid_at"):
            vals["paid_at"] = stamp
        elif "status" in vals and vals["status"] != "paid":
            vals["paid_at"] = None
        m = {**(old or {}), **vals}
        if ("qty" in vals or "unit" in vals) and m.get("qty") and m.get("unit") in ("pallet", "roll") and "sqft" not in vals:
            vals["sqft"] = round(m["qty"] * unit_sqft(m["unit"]))
    if t == "tasks":
        if vals.get("status") == "done" and (old or {}).get("status") != "done":
            vals["done_at"] = stamp
        elif "status" in vals and vals["status"] != "done":
            vals["done_at"] = None


def _after(t, rid, vals, old, con):
    if t == "posts":
        _sync_item_stage(con, get("posts", rid, con)["item_id"])
        if old and old["item_id"] != vals.get("item_id", old["item_id"]):
            _sync_item_stage(con, old["item_id"])
    if t == "orders" and vals.get("status") in pb.ORDER_ACTIVE + ("delivered", "paid"):
        o = get("orders", rid, con)
        if o.get("lead_id"):
            con.execute("UPDATE leads SET status='won', value=COALESCE(value, ?) WHERE id=? AND status!='won'", (o.get("price"), o["lead_id"]))
    if t == "tasks" and vals.get("status") == "done" and (old or {}).get("status") != "done":
        task = get("tasks", rid, con)
        if task.get("repeat_days"):
            _spawn_repeat(con, task)


def _sync_item_stage(con, item_id):
    """Every platform slot posted (or skipped) -> the piece is Posted. A slot scheduled -> at least Scheduled."""
    it = con.execute("SELECT stage, posted_at FROM items WHERE id=?", (item_id,)).fetchone()
    if not it:
        return
    rows = con.execute("SELECT status FROM posts WHERE item_id=?", (item_id,)).fetchall()
    st = [r["status"] for r in rows]
    stage = it["stage"]
    order = pb.STAGE_KEYS
    stamp = now_local().strftime("%Y-%m-%dT%H:%M")
    if st and all(s in ("posted", "skipped") for s in st) and any(s == "posted" for s in st):
        if stage != "posted":
            con.execute("UPDATE items SET stage='posted', posted_at=?, updated=? WHERE id=?", (stamp, time.time(), item_id))
    elif stage == "posted" and any(s in ("planned", "scheduled") for s in st):
        con.execute("UPDATE items SET stage='scheduled', posted_at=NULL, updated=? WHERE id=?", (time.time(), item_id))
    elif any(s == "scheduled" for s in st) and order.index(stage) < order.index("scheduled"):
        con.execute("UPDATE items SET stage='scheduled', updated=? WHERE id=?", (time.time(), item_id))


def _spawn_repeat(con, task):
    base = date.fromisoformat(task["due"]) if task.get("due") else today()
    nxt = base + timedelta(days=task["repeat_days"])
    while nxt <= today():
        nxt += timedelta(days=task["repeat_days"])
    exists = con.execute("SELECT 1 FROM tasks WHERE title=? AND status!='done' AND repeat_days=?",
                         (task["title"], task["repeat_days"])).fetchone()
    if exists:
        return
    now = time.time()
    con.execute("INSERT INTO tasks (created, updated, title, area, status, owner, notes, due, priority, repeat_days, item_id) "
                "VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (now, now, task["title"], task["area"], "todo", task.get("owner"), task.get("notes"), nxt.isoformat(),
                 task.get("priority") or 1, task["repeat_days"], task.get("item_id")))


def delete(t, rid):
    if t not in SPEC:
        raise KeyError(t)
    with store.db() as con:
        item_id = None
        if t == "posts":
            r = con.execute("SELECT item_id FROM posts WHERE id=?", (rid,)).fetchone()
            item_id = r and r["item_id"]
        for rt, col, how in REFS.get(t, []):
            if how == "delete":
                con.execute(f"DELETE FROM {rt} WHERE {col}=?", (rid,))
            else:
                con.execute(f"UPDATE {rt} SET {col}=NULL WHERE {col}=?", (rid,))
        con.execute(f"DELETE FROM {t} WHERE id=?", (rid,))
        if item_id:
            _sync_item_stage(con, item_id)


# ---------------------------------------------------------------- content

def item_detail(iid):
    with store.db() as con:
        it = get("items", iid, con)
        it["posts"] = [_row("posts", r) for r in con.execute("SELECT * FROM posts WHERE item_id=? ORDER BY at IS NULL, at, id", (iid,))]
        it["tasks"] = [_row("tasks", r) for r in con.execute("SELECT * FROM tasks WHERE item_id=? ORDER BY status='done', due", (iid,))]
        it["campaign"] = it["campaign_id"] and _row("campaigns", con.execute("SELECT id, name, color FROM campaigns WHERE id=?", (it["campaign_id"],)).fetchone())
        it["shoot"] = it["shoot_id"] and _row("shoots", con.execute("SELECT id, title, day, time, location FROM shoots WHERE id=?", (it["shoot_id"],)).fetchone())
        return it


def board(include_archived=False, posted_days=21):
    cutoff = (now_local() - timedelta(days=posted_days)).strftime("%Y-%m-%dT%H:%M")
    with store.db() as con:
        rows = con.execute(
            "SELECT * FROM items WHERE (? OR archived=0) AND (stage!='posted' OR posted_at>=? OR posted_at IS NULL) "
            "ORDER BY priority DESC, due IS NULL, due, id DESC", (1 if include_archived else 0, cutoff)).fetchall()
        items = [_row("items", r) for r in rows]
        posts = {}
        for r in con.execute("SELECT id, item_id, platform, status, at FROM posts"):
            posts.setdefault(r["item_id"], []).append(dict(r))
        camps = {r["id"]: dict(r) for r in con.execute("SELECT id, name, color FROM campaigns")}
    for it in items:
        it["posts"] = posts.get(it["id"], [])
        it["campaign"] = camps.get(it["campaign_id"])
        ck = it["checklist"] or []
        it["progress"] = [sum(1 for c in ck if c.get("done")), len(ck)]
        for k in ("caption", "notes"):
            it.pop(k, None)
    return items


def add_platform_slots(iid, platforms, at=None):
    with store.db() as con:
        have = {r["platform"] for r in con.execute("SELECT platform FROM posts WHERE item_id=?", (iid,))}
    out = []
    for p in platforms:
        if p in pb.PLATFORM_KEYS and p not in have:
            out.append(save("posts", {"item_id": iid, "platform": p, "at": at, "status": "planned"}))
    return out


def toggle_check(t, rid, field, idx, done=None, text=None, remove=False):
    with store.db() as con:
        row = get(t, rid, con)
        lst = row.get(field) or []
        if text is not None and idx is None:
            lst.append({"t": str(text).strip()[:200], "done": False})
        elif 0 <= idx < len(lst):
            if remove:
                lst.pop(idx)
            elif text is not None:
                lst[idx]["t"] = str(text).strip()[:200]
            else:
                lst[idx]["done"] = (not lst[idx].get("done")) if done is None else bool(done)
        else:
            raise ValueError("No such checklist line")
    return save(t, {field: lst}, rid)


def duplicate_item(iid, user=None):
    it = item_detail(iid)
    copy = {k: it[k] for k in ("kind", "pillar", "products", "platforms", "campaign_id", "hashtags", "notes", "caption")}
    copy["title"] = it["title"] + " (copy)"
    copy["checklist"] = [{"t": c["t"], "done": False} for c in it["checklist"] or []]
    return save("items", copy, user=user)


# ---------------------------------------------------------------- calendar + feed

def calendar(start: date, end: date):
    s, e = start.isoformat(), end.isoformat()
    ev = []
    with store.db() as con:
        for r in con.execute("SELECT p.id, p.platform, p.status, p.at, p.item_id, i.title, i.kind, i.stage, c.color "
                             "FROM posts p JOIN items i ON i.id=p.item_id LEFT JOIN campaigns c ON c.id=i.campaign_id "
                             "WHERE substr(p.at,1,10) BETWEEN ? AND ? ORDER BY p.at", (s, e)):
            ev.append({"type": "post", "id": r["id"], "item_id": r["item_id"], "day": r["at"][:10], "time": r["at"][11:16] or None,
                       "title": r["title"], "platform": r["platform"], "status": r["status"], "kind": r["kind"], "color": r["color"]})
        for r in con.execute("SELECT id, title, day, time, location, status FROM shoots WHERE day BETWEEN ? AND ? AND status!='cancelled'", (s, e)):
            ev.append({"type": "shoot", "id": r["id"], "day": r["day"], "time": r["time"], "title": r["title"],
                       "location": r["location"], "status": r["status"]})
        for r in con.execute("SELECT id, title, due, kind, stage FROM items WHERE due BETWEEN ? AND ? AND stage!='posted' AND archived=0", (s, e)):
            ev.append({"type": "due", "id": r["id"], "item_id": r["id"], "day": r["due"], "title": r["title"], "kind": r["kind"], "stage": r["stage"]})
        for r in con.execute("SELECT id, title, due, area FROM tasks WHERE due BETWEEN ? AND ? AND status!='done'", (s, e)):
            ev.append({"type": "task", "id": r["id"], "day": r["due"], "title": r["title"], "area": r["area"]})
        for r in con.execute("SELECT id, customer, day, time, city, address, grass, sqft, service, status FROM orders "
                             "WHERE day BETWEEN ? AND ? AND status NOT IN ('quote','cancelled')", (s, e)):
            ev.append({"type": "order", "id": r["id"], "day": r["day"], "time": r["time"], "status": r["status"], "service": r["service"],
                       "title": f"{r['customer']}: {_sqft_txt(r['sqft'])}{r['grass'] or ''}".strip(),
                       "location": ", ".join(x for x in (r["address"], r["city"]) if x)})
        for r in con.execute("SELECT id, name, renews FROM systems WHERE renews BETWEEN ? AND ? AND status='active'", (s, e)):
            ev.append({"type": "renewal", "id": r["id"], "day": r["renews"], "title": f"{r['name']} renews"})
        camps = [dict(r) for r in con.execute("SELECT id, name, color, start, end, status FROM campaigns "
                                              "WHERE start IS NOT NULL AND start<=? AND COALESCE(end, start)>=?", (e, s))]
    months = []
    d = start.replace(day=1)
    while d <= end:
        title, blurb, ideas = pb.SEASON[d.month]
        months.append({"month": d.strftime("%Y-%m"), "title": title, "blurb": blurb, "ideas": ideas})
        d = (d.replace(day=28) + timedelta(days=4)).replace(day=1)
    return {"start": s, "end": e, "events": ev, "campaigns": camps, "season": months}


def _ics_escape(s):
    return str(s or "").replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def ics(public_url=""):
    start = today() - timedelta(days=60)
    cal = calendar(start, today() + timedelta(days=365))
    labels = dict(pb.PLATFORMS)
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Preston OS//Tri Turf//EN", "CALSCALE:GREGORIAN",
             "X-WR-CALNAME:Tri Turf content", "X-WR-TIMEZONE:America/Chicago", "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
             "BEGIN:VTIMEZONE", "TZID:America/Chicago",
             "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0600", "TZOFFSETTO:-0500", "TZNAME:CDT", "DTSTART:19700308T020000",
             "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
             "BEGIN:STANDARD", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0600", "TZNAME:CST", "DTSTART:19701101T020000",
             "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD", "END:VTIMEZONE"]
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    for e in cal["events"]:
        if e["type"] == "post":
            summary = f"{labels.get(e['platform'], e['platform'])}: {e['title']}" + (" ✓" if e["status"] == "posted" else "")
        elif e["type"] == "shoot":
            summary = f"Shoot: {e['title']}"
        elif e["type"] == "due":
            summary = f"Due: {e['title']}"
        elif e["type"] == "task":
            summary = f"{e['area'] or 'Task'}: {e['title']}"
        elif e["type"] == "order":
            summary = f"{dict(pb.SERVICES).get(e['service'], 'Order').split(' ')[0]}: {e['title']}"
        else:
            summary = e["title"]
        d = e["day"].replace("-", "")
        lines += ["BEGIN:VEVENT", f"UID:triturf-{e['type']}-{e['id']}@preston-os", f"DTSTAMP:{stamp}"]
        if e.get("time"):
            hh, mm = e["time"].split(":")[:2]
            lines.append(f"DTSTART;TZID=America/Chicago:{d}T{hh}{mm}00")
            lines.append("DURATION:PT30M" if e["type"] == "post" else "DURATION:PT2H")
        else:
            nd = (date.fromisoformat(e["day"]) + timedelta(days=1)).strftime("%Y%m%d")
            lines += [f"DTSTART;VALUE=DATE:{d}", f"DTEND;VALUE=DATE:{nd}"]
        lines.append(f"SUMMARY:{_ics_escape(summary)}")
        if e.get("location"):
            lines.append(f"LOCATION:{_ics_escape(e['location'])}")
        if public_url:
            lines.append(f"URL:{public_url}/#cal")
        lines.append("END:VEVENT")
    lines.append("END:VCALENDAR")
    out = []
    for ln in lines:   # fold at 75 octets
        b = ln.encode()
        while len(b) > 74:
            cut = 74
            while (b[cut] & 0xC0) == 0x80:
                cut -= 1
            out.append(b[:cut].decode())
            b = b" " + b[cut:]
        out.append(b.decode())
    return "\r\n".join(out) + "\r\n"


# ---------------------------------------------------------------- today + insights

def post_goals():
    g = store.get("post_goals")
    if g is None:
        g = {"facebook": 3, "instagram": 3, "tiktok": 2, "gbp": 1}
    return {k: int(v) for k, v in g.items() if k in pb.PLATFORM_KEYS and int(v or 0) > 0}


def summary():
    t = today()
    ts = t.isoformat()
    ws = week_start(t)
    we = ws + timedelta(days=6)
    soon = (t + timedelta(days=30)).isoformat()
    labels = dict(pb.PLATFORMS)
    with store.db() as con:
        q = lambda sql, *a: [dict(r) for r in con.execute(sql, a)]
        overdue = q("SELECT id, title, kind, stage, due FROM items WHERE due<? AND stage!='posted' AND archived=0 ORDER BY due", ts)
        due_today = q("SELECT id, title, kind, stage, due FROM items WHERE due=? AND stage!='posted' AND archived=0", ts)
        posts_today = q("SELECT p.id, p.item_id, p.platform, p.status, p.at, i.title, i.kind FROM posts p JOIN items i ON i.id=p.item_id "
                        "WHERE substr(p.at,1,10)=? AND p.status IN ('planned','scheduled') ORDER BY p.at", ts)
        posts_late = q("SELECT p.id, p.item_id, p.platform, p.status, p.at, i.title, i.kind FROM posts p JOIN items i ON i.id=p.item_id "
                       "WHERE substr(p.at,1,10)<? AND p.status IN ('planned','scheduled') ORDER BY p.at", ts)
        posts_next = q("SELECT p.id, p.item_id, p.platform, p.status, p.at, i.title, i.kind FROM posts p JOIN items i ON i.id=p.item_id "
                       "WHERE substr(p.at,1,10)>? AND p.status IN ('planned','scheduled') ORDER BY p.at LIMIT 6", ts)
        done_week = q("SELECT platform, COUNT(*) n FROM posts WHERE status='posted' AND substr(COALESCE(posted_at, at),1,10) BETWEEN ? AND ? GROUP BY platform",
                      ws.isoformat(), we.isoformat())
        shoots = q("SELECT id, title, day, time, location, customer, release FROM shoots WHERE day>=? AND status='planned' ORDER BY day, time LIMIT 4", ts)
        tasks_due = q("SELECT id, title, area, due, status, priority, repeat_days FROM tasks WHERE status!='done' AND due<=? ORDER BY due, priority DESC", ts)
        tasks_week = q("SELECT COUNT(*) n FROM tasks WHERE status!='done' AND due>? AND due<=?", ts, (t + timedelta(days=7)).isoformat())[0]["n"]
        doing = q("SELECT id, title, area, due, status FROM tasks WHERE status='doing' ORDER BY due IS NULL, due LIMIT 5")
        renewals = q("SELECT id, name, renews, cost, cycle FROM systems WHERE status='active' AND renews BETWEEN ? AND ? ORDER BY renews", ts, soon)
        expiring = q("SELECT id, name, expires FROM assets WHERE expires BETWEEN ? AND ? ORDER BY expires", ts, soon)
        counts = {r["stage"]: r["n"] for r in con.execute("SELECT stage, COUNT(*) n FROM items WHERE archived=0 GROUP BY stage")}
        month = ts[:7]
        leads = q("SELECT source, COUNT(*) n, SUM(CASE WHEN status='won' THEN COALESCE(value,0) ELSE 0 END) won FROM leads "
                  "WHERE substr(day,1,7)=? GROUP BY source ORDER BY n DESC", month)
        open_leads = q("SELECT COUNT(*) n FROM leads WHERE status IN ('new','quoted')")[0]["n"]
        orders_next = q("SELECT id, customer, day, time, city, grass, sqft, service, status FROM orders WHERE status IN ('booked','cut','out') "
                        "AND (day IS NULL OR day<=?) ORDER BY day IS NULL, day, time LIMIT 12", (t + timedelta(days=7)).isoformat())
        orders_late = [o for o in orders_next if o["day"] and o["day"] < ts]
        quotes = q("SELECT COUNT(*) n FROM orders WHERE status='quote'")[0]["n"]
        unpaid = q("SELECT COUNT(*) n, SUM(COALESCE(price,0)-COALESCE(deposit,0)) amt FROM orders WHERE status='delivered'")[0]
    goals = post_goals()
    done = {r["platform"]: r["n"] for r in done_week}
    by_platform = [{"platform": p, "label": labels[p], "done": done.get(p, 0), "goal": g} for p, g in goals.items()]
    title, blurb, ideas = pb.SEASON[t.month]
    return {
        "date": ts, "week_start": ws.isoformat(),
        "season": {"title": title, "blurb": blurb, "ideas": ideas, "month": t.strftime("%B")},
        "overdue": overdue, "due_today": due_today,
        "posts_today": posts_today, "posts_late": posts_late, "posts_next": posts_next,
        "week": {"done": sum(min(x["done"], x["goal"]) for x in by_platform), "goal": sum(goals.values()),
                 "posted": sum(done.values()), "by_platform": by_platform},
        "shoots": shoots, "tasks_due": tasks_due, "tasks_week": tasks_week, "doing": doing,
        "renewals": renewals, "expiring": expiring,
        "counts": {k: counts.get(k, 0) for k in pb.STAGE_KEYS},
        "leads": {"month": leads, "total": sum(r["n"] for r in leads), "open": open_leads},
        "orders": {"next": orders_next, "late": len(orders_late), "quotes": quotes,
                   "week_sqft": round(sum(o["sqft"] or 0 for o in orders_next if o["day"] and ts <= o["day"])),
                   "unpaid": unpaid["n"], "unpaid_amt": round(unpaid["amt"] or 0, 2)},
    }


def insights(days=30):
    since = (today() - timedelta(days=days)).isoformat()
    with store.db() as con:
        posted = [_row("posts", r) | {"title": r["title"], "kind": r["kind"]} for r in con.execute(
            "SELECT p.*, i.title, i.kind FROM posts p JOIN items i ON i.id=p.item_id WHERE p.status='posted' "
            "AND substr(COALESCE(p.posted_at, p.at),1,10)>=?", (since,))]
        leads = [dict(r) for r in con.execute(
            "SELECT source, COUNT(*) n, SUM(status='won') won, SUM(CASE WHEN status='won' THEN COALESCE(value,0) ELSE 0 END) value "
            "FROM leads WHERE day>=? GROUP BY source ORDER BY n DESC", (since,))]
        by_kind = [dict(r) for r in con.execute("SELECT kind, COUNT(*) n FROM items WHERE stage='posted' AND substr(posted_at,1,10)>=? GROUP BY kind", (since,))]
        camps = [dict(r) for r in con.execute(
            "SELECT c.id, c.name, c.color, c.budget, c.spent, c.status, "
            "(SELECT COUNT(*) FROM items i WHERE i.campaign_id=c.id) items, "
            "(SELECT COUNT(*) FROM leads l WHERE l.campaign_id=c.id) leads, "
            "(SELECT COALESCE(SUM(value),0) FROM leads l WHERE l.campaign_id=c.id AND l.status='won') won "
            "FROM campaigns c WHERE c.status!='done' OR c.end>=? ORDER BY c.start DESC", (since,))]
    plat = {}
    for p in posted:
        m = p.get("metrics") or {}
        eng = sum(int(m.get(k) or 0) for k in ("likes", "comments", "shares", "saves"))
        p["engagement"] = eng
        p["reach"] = int(m.get("reach") or m.get("views") or 0)
        x = plat.setdefault(p["platform"], {"platform": p["platform"], "posts": 0, "engagement": 0, "reach": 0, "leads": 0})
        x["posts"] += 1
        x["engagement"] += eng
        x["reach"] += p["reach"]
        x["leads"] += int(m.get("leads") or 0)
    top = sorted(posted, key=lambda p: (p["engagement"], p["reach"]), reverse=True)[:5]
    return {"days": days, "posted": len(posted), "platforms": sorted(plat.values(), key=lambda x: -x["posts"]),
            "top": [{"id": p["id"], "item_id": p["item_id"], "title": p["title"], "platform": p["platform"],
                     "engagement": p["engagement"], "reach": p["reach"], "url": p.get("url")} for p in top],
            "leads": leads, "by_kind": by_kind, "campaigns": camps}


# ---------------------------------------------------------------- starters + export

def add_starter_tasks(user=None):
    t = today()
    have = {r["title"] for r in listing("tasks", "status!='done'")}
    n = 0
    for i, (area, title, rep, notes) in enumerate(pb.STARTER_TASKS):
        if title in have:
            continue
        save("tasks", {"title": title, "area": area, "repeat_days": rep, "notes": notes,
                       "due": (t + timedelta(days=min(rep, 1 + i % 7))).isoformat()}, user=user)
        n += 1
    return n


def add_starter_systems():
    have = {r["name"] for r in listing("systems")}
    n = 0
    for name, kind in pb.STARTER_SYSTEMS:
        if name not in have:
            save("systems", {"name": name, "kind": kind})
            n += 1
    return n


def export_all():
    out = {"exported": now_local().isoformat(), "app": "triturf"}
    for t in SPEC:
        out[t] = listing(t, order="id")
    return out


def import_all(data: dict):
    """Restore from export_all(). Replaces everything (users and settings are left alone)."""
    if data.get("app") != "triturf":
        raise ValueError("That isn't a Tri Turf export")
    with store.db() as con:
        for t in SPEC:
            con.execute(f"DELETE FROM {t}")
        for t in SPEC:
            fs = fields(t)
            for r in data.get(t) or []:
                cols = ["id", "created", "updated"] + [f for f in fs if f in r]
                vals = [r.get("id"), r.get("created") or time.time(), r.get("updated") or time.time()]
                vals += [json.dumps(r[f]) if fs[f] == "json" and r[f] is not None else r[f] for f in cols[3:]]
                con.execute(f"INSERT INTO {t} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", vals)
    return {t: len(data.get(t) or []) for t in SPEC}


def people():
    return [u["name"] or u["username"] for u in store.list_users()]


# ---------------------------------------------------------------- orders: pricing + quote calculator

def _sqft_txt(n):
    return f"{int(n):,} sq ft " if n else ""


def pricing() -> dict:
    p = {**pb.DEFAULT_PRICING, **(store.get("pricing") or {})}
    p["price"] = {g: float((p.get("price") or {}).get(g) or 0) for g in pb.GRASSES}
    return p


def save_pricing(b: dict) -> dict:
    p = pricing()
    num = lambda v, lo=0, hi=1e6: max(lo, min(hi, float(str(v).replace("$", "").replace(",", "") or 0)))
    try:
        for k in ("pallet_sqft", "roll_sqft"):
            if k in b:
                p[k] = num(b[k], 1, 20000)
        for k in ("delivery_base", "per_mile", "free_miles", "install_sqft", "tax_pct"):
            if k in b:
                p[k] = num(b[k], 0, 100000)
        if isinstance(b.get("price"), dict):
            for g in pb.GRASSES:
                if g in b["price"]:
                    p["price"][g] = num(b["price"][g], 0, 100)
    except ValueError:
        raise ValueError("Pricing should be numbers")
    store.put("pricing", p)
    return p


def unit_sqft(unit: str) -> float:
    p = pricing()
    return {"pallet": p["pallet_sqft"], "roll": p["roll_sqft"]}.get(unit, 1)


def quote(b: dict) -> dict:
    """Price an order from Settings -> Pricing. Returns line items so the customer can see the math."""
    p = pricing()
    unit = b.get("unit") or "pallet"
    grass = b.get("grass") or "Bermuda"
    try:
        qty = float(b.get("qty") or 0)
        sqft = float(b.get("sqft") or 0)
        miles = float(b.get("miles") or 0)
    except (TypeError, ValueError):
        raise ValueError("Quantity, square feet and miles should be numbers")
    if unit in ("pallet", "roll"):
        if not qty and sqft:            # they know the yard size: round up to whole pallets/rolls
            per = unit_sqft(unit)
            qty = -(-sqft // per) if sqft else 0
        sqft = qty * unit_sqft(unit)
    if sqft <= 0:
        raise ValueError("Enter square feet or how many pallets/rolls")
    lines = []
    rate = p["price"].get(grass, 0)
    label = {"pallet": f"{int(qty)} pallet{'s' if qty != 1 else ''}", "roll": f"{int(qty)} big roll{'s' if qty != 1 else ''}"}.get(unit, "")
    lines.append({"label": f"{grass} sod, {int(sqft):,} sq ft" + (f" ({label})" if label else ""), "amount": round(sqft * rate, 2)})
    service = b.get("service") or "delivery"
    if service in ("delivery", "install"):
        billable = max(0.0, miles - p["free_miles"])
        amt = p["delivery_base"] + billable * p["per_mile"]
        lines.append({"label": f"Delivery, {miles:g} mi" if miles else "Delivery", "amount": round(amt, 2)})
    if service == "install":
        lines.append({"label": "Installation", "amount": round(sqft * p["install_sqft"], 2)})
    sub = round(sum(x["amount"] for x in lines), 2)
    tax = round(sub * p["tax_pct"] / 100, 2) if p["tax_pct"] else 0
    if tax:
        lines.append({"label": f"Tax {p['tax_pct']:g}%", "amount": tax})
    missing = [g for g in [grass] if not rate] + (["delivery"] if service != "pickup" and not (p["delivery_base"] or p["per_mile"]) else []) \
        + (["install"] if service == "install" and not p["install_sqft"] else [])
    return {"sqft": round(sqft), "qty": qty if unit != "sqft" else None, "lines": lines, "total": round(sub + tax, 2),
            "over_150": miles > 150, "missing": missing}
