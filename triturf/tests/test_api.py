"""API tests for Tri Turf. Run from triturf/: pip install -r requirements.txt pytest && python -m pytest -q tests"""
import os
import sys
import tempfile
from datetime import date, timedelta

os.environ["DATA_DIR"] = tempfile.mkdtemp()
os.environ["HUB_TOKEN"] = "hubtok"
os.environ.pop("AI_URL", None)
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

T = date.today()
d = lambda n: (T + timedelta(days=n)).isoformat()  # noqa: E731


def client():
    return TestClient(app)


def test_everything():
    with client() as c:
        assert c.get("/api/auth").json()["setup"] is True
        assert c.get("/api/board").status_code == 401
        assert c.post("/api/setup", json={"password": "short"}).status_code == 400
        assert c.post("/api/setup", json={"password": "password123"}).status_code == 200
        assert c.post("/api/setup", json={"password": "password123"}).status_code == 409

        # a piece with default checklist + platforms, slots, stage sync
        it = c.post("/api/items", json={"title": "Install reel", "kind": "reel", "due": d(-1), "slots": True, "slot_at": d(0) + "T09:00"}).json()
        assert it["stage"] == "idea" and len(it["checklist"]) > 5 and it["owner"] == "Preston"
        full = c.get(f"/api/items/{it['id']}").json()
        assert {p["platform"] for p in full["posts"]} == {"instagram", "facebook", "tiktok"}
        p0 = full["posts"][0]["id"]
        c.post(f"/api/posts/{p0}", json={"status": "scheduled"})
        assert c.get(f"/api/items/{it['id']}").json()["stage"] == "scheduled"
        s = c.get("/api/today").json()
        assert len(s["overdue"]) == 1 and len(s["posts_today"]) == 3
        for p in full["posts"]:
            c.post(f"/api/posts/{p['id']}", json={"status": "posted", "metrics": {"likes": 5, "reach": 100}})
        item = c.get(f"/api/items/{it['id']}").json()
        assert item["stage"] == "posted" and item["posted_at"]
        assert c.get("/api/today").json()["week"]["posted"] == 3
        # un-posting one slot drops it back to scheduled
        c.post(f"/api/posts/{p0}", json={"status": "planned"})
        assert c.get(f"/api/items/{it['id']}").json()["stage"] == "scheduled"
        assert c.get("/api/insights").json()["posted"] == 2

        # checklist add / toggle / remove
        r = c.post(f"/api/items/{it['id']}/check", json={"idx": None, "text": "Drone shot"}).json()
        n = len(r["checklist"])
        r = c.post(f"/api/items/{it['id']}/check", json={"idx": n - 1}).json()
        assert r["checklist"][-1]["done"] is True
        r = c.post(f"/api/items/{it['id']}/check", json={"idx": n - 1, "remove": True}).json()
        assert len(r["checklist"]) == n - 1

        # validation
        assert c.post("/api/items", json={"title": "x", "kind": "nope"}).status_code == 400
        assert c.post("/api/items", json={"kind": "post"}).status_code == 400
        assert c.post("/api/items", json={"title": "x", "due": "tomorrow"}).status_code == 400
        assert c.post("/api/posts", json={"item_id": 9999, "platform": "facebook"}).status_code == 400
        assert c.get("/api/bogus").status_code == 404

        # repeating task spawns the next one
        t = c.post("/api/tasks", json={"title": "Weekly GBP post", "repeat_days": 7, "due": d(0)}).json()
        c.post(f"/api/tasks/{t['id']}", json={"status": "done"})
        open_tasks = [x for x in c.get("/api/tasks").json()["rows"] if x["status"] != "done"]
        assert [x["due"] for x in open_tasks if x["title"] == "Weekly GBP post"] == [d(7)]
        assert c.post("/api/starters/tasks").json()["added"] > 5
        assert c.post("/api/starters/tasks").json()["added"] == 0

        # shoots, campaigns, leads, systems, calendar, feed
        sh = c.post("/api/shoots", json={"title": "Smith install", "day": d(2), "time": "08:00"}).json()
        assert sh["gear"][0]["t"]
        c.post(f"/api/shoots/{sh['id']}/items", json={"item_ids": [it["id"]]})
        assert c.get(f"/api/shoots/{sh['id']}").json()["items"][0]["id"] == it["id"]
        camp = c.post("/api/campaigns", json={"name": "Spring", "start": d(-3), "end": d(30)}).json()
        c.post("/api/leads", json={"name": "Jim", "source": "Facebook", "status": "won", "value": 2500, "campaign_id": camp["id"]})
        assert c.get("/api/today").json()["leads"]["total"] == 1
        sysrow = c.post("/api/systems", json={"name": "Domain", "renews": d(10)}).json()
        assert c.get("/api/today").json()["renewals"][0]["id"] == sysrow["id"]
        cal = c.get(f"/api/calendar?start={d(-5)}&end={d(20)}").json()
        assert {"post", "shoot", "renewal", "task"} <= {e["type"] for e in cal["events"]}
        assert c.get(f"/api/calendar?start={d(0)}&end={d(200)}").status_code == 400
        url = c.get("/api/settings").json()["ics_url"]
        feed = c.get("/cal/" + url.split("/cal/")[1])
        assert feed.status_code == 200 and "BEGIN:VEVENT" in feed.text and "Shoot: Smith install" in feed.text
        assert c.get("/cal/wrong.ics").status_code == 404

        # deleting a piece removes its slots and unlinks the shoot
        c.delete(f"/api/items/{it['id']}")
        assert c.get("/api/posts").json()["rows"] == []
        assert c.get(f"/api/shoots/{sh['id']}").json()["items"] == []

        # export / import round trip
        dump = c.get("/api/export").json()
        assert c.post("/api/import", json=dump).json()["tasks"] == len(dump["tasks"])
        assert c.post("/api/import", json={"app": "gym"}).status_code == 400

        # JACK without an Ollama address fails cleanly
        x = c.post("/api/items", json={"title": "Caption me"}).json()
        r = c.post("/api/jack/captions", json={"item_id": x["id"]})
        assert r.status_code == 400 and "Ollama" in r.json()["detail"]

        # people: editor and viewer
        assert c.post("/api/users", json={"username": "dad", "name": "Dad", "password": "password123", "role": "editor"}).status_code == 200
        assert c.post("/api/users", json={"username": "crew", "password": "password123", "role": "viewer"}).status_code == 200
        assert c.post("/api/users", json={"username": "dad", "password": "password123"}).status_code == 400
        me = c.get("/api/users").json()[0]
        assert c.post(f"/api/users/{me['id']}", json={"role": "editor"}).status_code == 400   # last admin
        assert "Dad" in c.get("/api/meta").json()["people"]

    with client() as dad:
        assert dad.post("/api/login", json={"username": "dad", "password": "password123"}).status_code == 200
        assert dad.post("/api/tasks", json={"title": "Dad's task"}).json()["owner"] == "Dad"
        assert dad.post("/api/settings", json={"ai_url": "http://x"}).status_code == 403
        assert dad.get("/api/users").status_code == 403
        assert "ics_url" not in dad.get("/api/settings").json()

    with client() as crew:
        assert crew.post("/api/login", json={"username": "crew", "password": "password123"}).status_code == 200
        assert crew.get("/api/board").status_code == 200
        assert crew.post("/api/tasks", json={"title": "nope"}).status_code == 403
        assert crew.post("/api/password", json={"old": "password123", "new": "password456"}).status_code == 200

    with client() as hub:
        h = {"authorization": "Bearer hubtok"}
        assert hub.get("/api/hub/today").status_code == 401
        assert hub.get("/api/hub/today", headers=h).json()["version"]
        assert hub.get("/api/board", headers=h).status_code == 401
        assert hub.post("/api/hub/actions/add_idea", headers=h, json={"title": "From JACK"}).json()["stage"] == "idea"
        assert hub.post("/api/hub/actions/add_task", headers=h, json={"title": "From the hub", "area": "IT"}).status_code == 200
        assert hub.get("/api/hub/manifest", headers=h).json()["app"] == "triturf"
        assert hub.get("/api/hub/health").json()["ok"]
        assert "Tri Turf" in hub.get("/").text


def test_jack_with_fake_ollama(monkeypatch):
    import json as _json

    import httpx

    from app import jack

    def handler(request):
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "qwen3:14b"}]})
        body = _json.loads(request.content)
        props = body["format"]["properties"]
        if "captions" in props:
            out = {"captions": [{"platform": p, "text": f"Fresh cut daily on {p}"} for p in props["captions"]["items"]["properties"]["platform"]["enum"]]}
        elif "shots" in props:
            out = {"shots": ["Wide of the yard before", "Drone pull-back after"]}
        else:
            out = {"ideas": [{"title": "Sunrise harvest reel", "kind": "reel", "pillar": "On the farm", "why": "Shows fresh cut daily", "products": ["Bermuda", "Gravel"]},
                             {"title": "", "kind": "post", "pillar": "x", "why": ""}]}
        return httpx.Response(200, json={"message": {"content": "<think>hm</think>" + _json.dumps(out)}})

    real = httpx.AsyncClient
    monkeypatch.setattr(jack.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(handler), **k))
    monkeypatch.setenv("AI_URL", "http://ollama.test:11434")
    with client() as c:
        c.post("/api/login", json={"username": "preston", "password": "password123"})
        assert c.get("/api/jack/test").json()["has_model"] is True
        it = c.post("/api/items", json={"title": "Smith install", "kind": "reel", "slots": True}).json()
        caps = c.post("/api/jack/captions", json={"item_id": it["id"]}).json()["captions"]
        assert {x["platform"] for x in caps} == {"instagram", "facebook", "tiktok"}
        assert len(c.post("/api/jack/shotlist", json={"item_id": it["id"]}).json()["shots"]) == 2
        ideas = c.post("/api/jack/ideas", json={"month": 4}).json()["ideas"]
        assert len(ideas) == 1 and ideas[0]["products"] == ["Bermuda"]


def test_orders_and_quotes():
    from app import turf
    with client() as c:
        assert c.post("/api/login", json={"username": "preston", "password": "password123"}).status_code == 200
        q = c.post("/api/quote", json={"grass": "Zoysia", "unit": "pallet", "qty": 3, "service": "install", "miles": 40}).json()
        assert q["sqft"] == 1350 and "Zoysia" in q["missing"] and "delivery" in q["missing"]
        c.post("/api/settings", json={"pricing": {"price": {"Zoysia": 0.6}, "delivery_base": 50, "per_mile": 2, "free_miles": 10,
                                                  "install_sqft": 0.35, "tax_pct": 9.75}})
        q = c.post("/api/quote", json={"grass": "Zoysia", "unit": "pallet", "qty": 3, "service": "install", "miles": 40}).json()
        assert not q["missing"]
        sub = 1350 * 0.6 + 50 + 30 * 2 + 1350 * 0.35
        assert abs(q["total"] - round(sub * 1.0975, 2)) < 0.02, q
        q = c.post("/api/quote", json={"grass": "Bermuda", "unit": "pallet", "sqft": 1000, "service": "pickup"}).json()
        assert q["qty"] == 3 and q["sqft"] == 1350
        assert c.post("/api/quote", json={"unit": "sqft"}).status_code == 400
        assert c.post("/api/settings", json={"pricing": {"per_mile": "abc"}}).status_code == 400
        lead = c.post("/api/leads", json={"name": "Smith yard"}).json()
        day = turf.today().isoformat()
        o = c.post("/api/orders", json={"customer": "Smith", "grass": "Zoysia", "unit": "pallet", "qty": 2, "day": day,
                                        "status": "booked", "lead_id": lead["id"], "price": 900}).json()
        assert o["sqft"] == 900
        assert [x for x in c.get("/api/leads").json()["rows"] if x["id"] == lead["id"]][0]["status"] == "won"
        assert c.post("/api/orders", json={"customer": "X", "grass": "Rye"}).status_code == 400
        s = c.get("/api/hub/today", headers={"Authorization": "Bearer hubtok"}).json()
        assert s["orders"]["next"][0]["customer"] == "Smith" and s["orders"]["week_sqft"] == 900, s["orders"]
        cal = c.get(f"/api/calendar?start={day}&end={day}").json()
        assert any(e["type"] == "order" for e in cal["events"])
        c.post(f"/api/orders/{o['id']}", json={"status": "paid"})
        assert c.get("/api/orders").json()["rows"][0]["paid_at"]
        assert "orders" in c.get("/api/export").json()
        ics = c.get("/" + c.get("/api/settings").json()["ics_url"].split("://", 1)[1].split("/", 1)[1]).text
        assert "Smith" in ics
