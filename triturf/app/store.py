"""SQLite storage: users (with roles, so Dad and your brother can have their own Tri Turf logins), sessions
and settings. Everything lives in /data/triturf.db."""
import hashlib
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager

DATA_DIR = os.environ.get("DATA_DIR", "/data")
DB_PATH = os.path.join(DATA_DIR, "triturf.db")
SESSION_DAYS = 365
ROLES = ("admin", "editor", "viewer")   # admin: everything + users/settings; editor: all work; viewer: read-only

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, pw_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT 'editor', created REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created REAL NOT NULL, expires REAL NOT NULL, agent TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


@contextmanager
def db():
    os.makedirs(DATA_DIR, exist_ok=True)
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    try:
        yield con
        con.commit()
    finally:
        con.close()


def init():
    with db() as con:
        con.executescript(SCHEMA)
        con.execute("DELETE FROM sessions WHERE expires < ?", (time.time(),))
        seed = os.environ.get("APP_PASSWORD", "")
        if seed and not con.execute("SELECT 1 FROM users").fetchone():
            create_user(con, os.environ.get("APP_USER", "preston"), seed, role="admin", name="Preston")


# ---------------------------------------------------------------- passwords + sessions

def hash_pw(pw: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, 310_000)
    return f"pbkdf2${salt.hex()}${dk.hex()}"


def check_pw(pw: str, stored: str) -> bool:
    try:
        _, salt, dk = stored.split("$")
    except ValueError:
        return False
    return secrets.compare_digest(hash_pw(pw, bytes.fromhex(salt)).split("$")[2], dk)


def _uname(u: str) -> str:
    u = str(u or "").strip().lower()
    if not u or len(u) > 40 or not all(c.isalnum() or c in "._-" for c in u):
        raise ValueError("Usernames are letters, numbers, dots, dashes (up to 40)")
    return u


def create_user(con, username: str, pw: str, role: str = "editor", name: str = ""):
    if role not in ROLES:
        raise ValueError("Unknown role")
    if len(pw) < 8:
        raise ValueError("Use at least 8 characters")
    u = _uname(username)
    if con.execute("SELECT 1 FROM users WHERE username=?", (u,)).fetchone():
        raise ValueError("That username is taken")
    cur = con.execute("INSERT INTO users(username, pw_hash, name, role, created) VALUES (?,?,?,?,?)",
                      (u, hash_pw(pw), (name or u).strip()[:60], role, time.time()))
    return cur.lastrowid


def has_users() -> bool:
    with db() as con:
        return bool(con.execute("SELECT 1 FROM users").fetchone())


def login(username: str, pw: str, agent: str = "") -> str | None:
    with db() as con:
        u = con.execute("SELECT * FROM users WHERE username=?", (str(username).strip().lower(),)).fetchone()
        if not u or not check_pw(pw, u["pw_hash"]):
            return None
        tok = secrets.token_urlsafe(32)
        now = time.time()
        con.execute("INSERT INTO sessions VALUES (?,?,?,?,?)", (tok, u["id"], now, now + SESSION_DAYS * 86400, agent[:200]))
        return tok


def session_user(tok: str | None):
    if not tok:
        return None
    with db() as con:
        r = con.execute("SELECT u.id, u.username, u.name, u.role FROM sessions s JOIN users u ON u.id=s.user_id "
                        "WHERE s.token=? AND s.expires>?", (tok, time.time())).fetchone()
        return dict(r) if r else None


def logout(tok: str):
    with db() as con:
        con.execute("DELETE FROM sessions WHERE token=?", (tok,))


def change_password(user_id: int, old: str, new: str, keep_token: str = "") -> bool:
    with db() as con:
        u = con.execute("SELECT pw_hash FROM users WHERE id=?", (user_id,)).fetchone()
        if not u or not check_pw(old, u["pw_hash"]):
            return False
        con.execute("UPDATE users SET pw_hash=? WHERE id=?", (hash_pw(new), user_id))
        con.execute("DELETE FROM sessions WHERE user_id=? AND token!=?", (user_id, keep_token))   # sign out other devices
        return True


def list_users():
    with db() as con:
        return [dict(r) for r in con.execute("SELECT id, username, name, role, created FROM users ORDER BY id")]


def update_user(uid: int, data: dict, acting_id: int):
    with db() as con:
        u = con.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
        if not u:
            raise KeyError(uid)
        role = data.get("role", u["role"])
        if role not in ROLES:
            raise ValueError("Unknown role")
        if u["role"] == "admin" and role != "admin" and _admins(con) <= 1:
            raise ValueError("Keep at least one admin")
        name = str(data.get("name", u["name"]) or u["username"]).strip()[:60]
        con.execute("UPDATE users SET role=?, name=? WHERE id=?", (role, name, uid))
        if data.get("password"):
            if len(str(data["password"])) < 8:
                raise ValueError("Use at least 8 characters")
            con.execute("UPDATE users SET pw_hash=? WHERE id=?", (hash_pw(str(data["password"])), uid))
            if uid != acting_id:
                con.execute("DELETE FROM sessions WHERE user_id=?", (uid,))


def delete_user(uid: int, acting_id: int):
    if uid == acting_id:
        raise ValueError("You can't remove yourself")
    with db() as con:
        u = con.execute("SELECT role FROM users WHERE id=?", (uid,)).fetchone()
        if not u:
            raise KeyError(uid)
        if u["role"] == "admin" and _admins(con) <= 1:
            raise ValueError("Keep at least one admin")
        con.execute("DELETE FROM sessions WHERE user_id=?", (uid,))
        con.execute("DELETE FROM users WHERE id=?", (uid,))


def _admins(con) -> int:
    return con.execute("SELECT COUNT(*) FROM users WHERE role='admin'").fetchone()[0]


# ---------------------------------------------------------------- settings

def get(key: str, default=None):
    with db() as con:
        r = con.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
        return json.loads(r["value"]) if r else default


def put(key: str, value):
    with db() as con:
        if value is None:
            con.execute("DELETE FROM settings WHERE key=?", (key,))
        else:
            con.execute("INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                        (key, json.dumps(value)))


def conf(key: str, env: str | None = None, default=""):
    """A setting where the stack's env var wins, then the value saved in Settings."""
    if env and os.environ.get(env):
        return os.environ[env]
    v = get(key)
    return default if v in (None, "") else v
