"""Habits: streaks, counts, gym auto-check, validation. Run: python hub/tests/test_habits.py"""
import os, tempfile, sys
os.environ["DATA_DIR"]=tempfile.mkdtemp(); os.environ["HUB_PASSWORD"]="pw"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fastapi.testclient import TestClient
from app import main, habits
from datetime import timedelta
from app.daily import today
c=TestClient(main.app); c.__enter__()
r=c.post("/api/login",json={"password":"pw"}); assert r.status_code==200, r.text
assert c.post("/api/habits/starters").json()["added"]==6
s=c.get("/api/habits").json(); assert len(s["habits"])==6, s
bible=[h for h in s["habits"] if h["name"]=="Read my Bible"][0]
t=today()
# backdate created
from app import store
with store.db() as con: con.execute("UPDATE habits SET created=created-86400*30")
for i in range(1,6): c.post(f"/api/habits/{bible['id']}/check",json={"day":(t-timedelta(i)).isoformat(),"toggle":True})
h=[x for x in c.get("/api/habits").json()["habits"] if x["id"]==bible["id"]][0]
assert h["streak"]==5 and not h["done_today"], h
c.post(f"/api/habits/{bible['id']}/check",json={"toggle":True})
h=[x for x in c.get("/api/habits").json()["habits"] if x["id"]==bible["id"]][0]
assert h["streak"]==6 and h["done_today"] and h["best"]==6, h
# water count
w=[x for x in c.get("/api/habits").json()["habits"] if x["target"]==8][0]
for _ in range(3): c.post(f"/api/habits/{w['id']}/check",json={})
w=[x for x in c.get("/api/habits").json()["habits"] if x["id"]==w["id"]][0]; assert w["today"]==3 and not w["done_today"]
# gym sync
g=[x for x in c.get("/api/habits").json()["habits"] if x["source"]=="gym"][0]
mon=t-timedelta(t.weekday())
lw=[(mon-timedelta(7-i)).isoformat() for i in range(4)]
assert habits.sync_auto("gym", lw+[t.isoformat()])==5
g=[x for x in c.get("/api/habits").json()["habits"] if x["id"]==g["id"]][0]
assert g["progress"]["done"]==1 and g["streak"]==1 and g["week"][-1]["auto"], g
# manual not overwritten, future refused, validation
assert c.post(f"/api/habits/{g['id']}/check",json={"day":(t+timedelta(1)).isoformat()}).status_code==400
assert c.post("/api/habits",json={"name":""}).status_code==400
assert c.post("/api/habits",json={"name":"x","per_week":9}).status_code==400
hid=c.post("/api/habits",json={"name":"Gym MWF","weekdays":[0,2,4]}).json()["id"]
c.post(f"/api/habits/{hid}/move",json={"step":-10}); assert c.get("/api/habits").json()["habits"][0]["id"]==hid
c.post(f"/api/habits/{hid}/archive",json={}); assert all(x["id"]!=hid for x in c.get("/api/habits").json()["habits"])
assert c.delete(f"/api/habits/{hid}").status_code==200
print("ok")
