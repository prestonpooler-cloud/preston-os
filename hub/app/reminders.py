"""Sends Daily reminders through Home Assistant's notify service (the HA iPhone app).

- Morning digest at a set time: to-dos due today/overdue, routines due, vehicle service coming up.
- A to-do with a time gets its own push at that time.
- Vehicle service shows in the digest when it first turns "soon", when it turns overdue, then weekly.
"""
import asyncio
import logging
from datetime import date, timedelta

from . import daily, ha, store

log = logging.getLogger("hub.reminders")


def cfg():
    return {
        "service": store.get("notify_service") or "",
        "digest": store.get("digest_time") or "07:00",
        "digest_on": store.get("digest_on", True) is not False,
        "url": (store.conf("hub_public_url", "HUB_PUBLIC_URL") or "").rstrip("/"),
    }


def _link(c, frag="daily"):
    return f"{c['url']}/#{frag}" if c["url"] else None


def digest_text(force=False):
    s = daily.summary()
    t = daily.today().isoformat()
    lines = []
    if s["tasks"]:
        over = [x for x in s["tasks"] if x["status"] == "overdue"]
        lines.append(f"To-do ({len(s['tasks'])}{f', {len(over)} overdue' if over else ''}): "
                     + ", ".join(x["title"] for x in s["tasks"][:4]) + ("…" if len(s["tasks"]) > 4 else ""))
    due_r = [r for r in s["routines"] if r["status"] in ("overdue", "today")]
    soon_r = [r for r in s["routines"] if r["status"] == "soon" and r["remind"]]
    if due_r:
        lines.append("Routines: " + ", ".join(r["title"] for r in due_r[:4]) + ("…" if len(due_r) > 4 else ""))
    for r in soon_r[:3]:
        lines.append(f"Coming up: {r['title']} in {r['days']} day{'s' if r['days'] != 1 else ''}")
    svc_ids = []
    for sv in s["service"]:
        with store.db() as con:
            row = con.execute("SELECT reminded FROM service_items WHERE id=?", (sv["id"],)).fetchone()
        last = (row["reminded"] or "") if row else ""
        st, _, day = last.partition(":")
        stale = not day or date.fromisoformat(day) <= daily.today() - timedelta(days=7)
        if force or st != sv["status"] or stale:
            lines.append(daily.service_text(sv))
            svc_ids.append((sv["id"], f"{sv['status']}:{t}"))
    return lines, svc_ids


async def send_digest(force=False):
    c = cfg()
    if not (c["service"] and ha.configured()):
        return {"ok": False, "error": "Pick the phone to notify in Settings first"}
    lines, svc_ids = digest_text(force)
    if not lines:
        if not force:
            return {"ok": True, "sent": False}
        lines = ["Nothing due today. Enjoy it."]
    await ha.notify(c["service"], "Today", "\n".join(lines), _link(c))
    with store.db() as con:
        for iid, mark in svc_ids:
            con.execute("UPDATE service_items SET reminded=? WHERE id=?", (mark, iid))
    return {"ok": True, "sent": True, "text": "\n".join(lines)}


async def tick():
    c = cfg()
    if not (c["service"] and ha.configured()):
        return
    now = daily.now_local()
    today = now.date().isoformat()
    hhmm = now.strftime("%H:%M")
    if c["digest_on"] and hhmm >= c["digest"] and store.get("digest_sent") != today:
        store.put("digest_sent", today)       # mark first so a failing HA doesn't spam retries every minute
        await send_digest()
    with store.db() as con:
        due = con.execute("SELECT id, title, notes FROM tasks WHERE done_at IS NULL AND due=? AND due_time IS NOT NULL "
                          "AND due_time<=? AND COALESCE(reminded,'')<>?", (today, hhmm, today)).fetchall()
        for t in due:
            con.execute("UPDATE tasks SET reminded=? WHERE id=?", (today, t["id"]))
    for t in due:
        await ha.notify(c["service"], "To-do", t["title"] + (f"\n{t['notes'][:120]}" if t["notes"] else ""), _link(c))


async def loop():
    await asyncio.sleep(5)
    while True:
        try:
            await tick()
        except Exception as e:  # never let a bad HA response kill the loop
            log.warning("reminder tick failed: %s", e)
        await asyncio.sleep(60 - daily.now_local().second + 1)
