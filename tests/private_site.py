"""The site is for its owner: with sign-up closed nobody new gets in, and nothing that already worked stops.

Runner: own-server. `python3 tests/run.py tests/private_site.py` calls this file as
`private_site.py <app-root> <data-dir> <port>` and starts no server of its own.
A folder named `logs` must exist next to <data-dir>.

Phase 1 runs the server open (the way every other test runs it) and makes a member, a key and a guest.
Phase 2 restarts it closed, as shipped, on the same data and proves the member and the key are untouched.
Phase 3 starts an empty database closed and proves the first owner can still be created, exactly once.
"""
import concurrent.futures
import http.cookiejar
import json
import os
import shutil
import signal
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request

APP, DATA, PORT = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = f"http://127.0.0.1:{PORT}"
results = []


def check(name, ok, detail=""):
    ok = bool(ok)
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


def send(opener, method, path, body=None, headers=None):
    data = None
    h = dict(headers or {})
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with opener.open(req, timeout=60) as res:
            payload, status = res.read(), res.status
    except urllib.error.HTTPError as err:
        payload, status = err.read(), err.code
    try:
        return status, json.loads(payload or b"{}")
    except ValueError:
        return status, {}


class Client:
    def __init__(self):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None, headers=None):
        return send(self.opener, method, path, body, headers)


plain = urllib.request.build_opener()


def code(out):
    return (out.get("error") or {}).get("code", "")


def boot(data, open_signup):
    env = dict(os.environ, TREG_MODE="mock", SUPER_MODE="mock", PARALLAX_DATA_DIR=data)
    env.pop("PARALLAX_OPEN_SIGNUP", None)
    if open_signup:
        env["PARALLAX_OPEN_SIGNUP"] = "1"
    log = open(os.path.join(os.path.dirname(DATA), "logs", f"private-{os.path.basename(data)}-{int(open_signup)}.log"), "wb")
    proc = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-p", PORT], cwd=APP, env=env, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    for _ in range(120):
        try:
            urllib.request.urlopen(BASE + "/api/auth/me", timeout=2).read()
            return proc
        except Exception:
            time.sleep(0.5)
    raise SystemExit("the server did not start")


def stop(proc):
    os.killpg(proc.pid, signal.SIGTERM)
    proc.wait()


def users(data):
    db = sqlite3.connect(f"{data}/parallax.db", timeout=10)
    try:
        return db.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    finally:
        db.close()


PW = "correct horse battery"

# ----------------------------- phase 1: open, set things up -----------------------------
proc = boot(DATA, True)
try:
    owner = Client()
    s, out = owner.call("POST", "/api/auth/signup", {"email": "owner@example.com", "password": PW, "name": "Owner"})
    check("open: sign-up works", s == 200 and out["user"]["isGuest"] is False, f"{s}")
    s, out = owner.call("POST", "/api/developer/keys", {"name": "shop", "scopes": ["read", "generate"]})
    KEY = out.get("secret", "")
    check("open: the member makes a pxk_ key", s == 201 and KEY.startswith("pxk_"), f"{s}")
    guest = Client()
    s, out = guest.call("POST", "/api/auth/guest")
    check("open: a guest can be made", s == 200 and out["user"]["isGuest"] is True, f"{s}")
    s, out = guest.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "a guest picture"})
    check("open: the guest generates", s == 200, f"{s}")
    s, out = Client().call("GET", "/api/auth/me")
    check("open: the session says sign-up is open", out.get("openSignup") is True, str(out))
    time.sleep(3)
finally:
    stop(proc)

# ----------------------------- phase 2: closed, as shipped -----------------------------
before = users(DATA)
proc = boot(DATA, False)
try:
    anon = Client()
    s, out = anon.call("GET", "/api/auth/me")
    check("closed: the session says sign-up is closed", s == 200 and out.get("openSignup") is False and out.get("user") is None, str(out))
    s, out = anon.call("POST", "/api/auth/signup", {"email": "intruder@example.com", "password": PW, "name": "X"})
    check("closed: sign-up is 403 with a Spanish message", s == 403 and code(out) == "signup_closed" and "cerrad" in out["error"]["message"].lower(), f"{s} {out}")
    s, out = anon.call("POST", "/api/auth/guest")
    check("closed: a guest is 403", s == 403 and code(out) == "signup_closed", f"{s} {out}")
    check("closed: nothing was created", users(DATA) == before, f"{before} -> {users(DATA)}")
    s, out = anon.call("GET", "/api/auth/me")
    check("closed: still signed out after those attempts", out.get("user") is None)
    s, out = anon.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "x"})
    check("closed: a signed-out visitor cannot generate", s in (401, 403), f"{s}")
    s, out = anon.call("GET", "/api/explore")
    check("closed: public pages still answer", s == 200, f"{s}")
    s, out = anon.call("GET", "/join", headers={"Accept": "text/html"})

    # the member and the key are untouched
    s, out = owner.call("GET", "/api/auth/me")
    check("closed: the existing session is still signed in", s == 200 and out["user"]["email"] == "owner@example.com", f"{s}")
    s, out = owner.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "owner picture"})
    check("closed: the member generates on the web", s == 200, f"{s} {str(out)[:120]}")
    again = Client()
    s, out = again.call("POST", "/api/auth/login", {"email": "owner@example.com", "password": PW})
    check("closed: log in works", s == 200 and out["user"]["email"] == "owner@example.com", f"{s}")
    H = {"Authorization": f"Bearer {KEY}"}
    s, q = send(plain, "POST", "/api/v1/quote", {"modelId": "flux-schnell", "prompt": "a kite"}, H)
    check("closed: the key still quotes", s == 200 and q.get("affordable") is True, f"{s}")
    s, g = send(plain, "POST", "/api/v1/generations", {"modelId": "flux-schnell", "prompt": "a kite"}, H)
    check("closed: the key still generates (REST)", s == 201 and g["generations"][0]["id"], f"{s} {str(g)[:100]}")
    s, t = send(plain, "POST", "/api/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "generate", "arguments": {"modelId": "flux-schnell", "prompt": "a kite"}}}, {**H, "MCP-Protocol-Version": "2025-11-25"})
    check("closed: the key still generates (MCP)", s == 200 and not t["result"].get("isError"), f"{s} {str(t)[:120]}")

    # the leftover guest keeps its data, not its access
    s, out = guest.call("GET", "/api/auth/me")
    check("closed: the old guest is still signed in and sees its data", s == 200 and out["user"]["isGuest"] is True, f"{s}")
    s, out = guest.call("GET", "/api/jobs")
    check("closed: the guest still lists its past work", s == 200 and len(out["jobs"]) >= 1, f"{s} {str(out)[:80]}")
    s, out = guest.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "guest again"})
    check("closed: the guest cannot start a generation", s == 403 and code(out) == "account_required", f"{s} {out}")
    s, out = guest.call("POST", "/api/super/chats", {})
    cid = (out.get("chat") or {}).get("id")
    if cid:
        s, out = guest.call("POST", f"/api/super/chats/{cid}/messages", {"text": "hello"})
        check("closed: the guest cannot start agent work", s == 403 and code(out) == "account_required", f"{s} {out}")
    time.sleep(3)
finally:
    stop(proc)

# ----------------------------- phase 3: a fresh install makes its first owner -----------------------------
FRESH = DATA.rstrip("/") + "-fresh"
shutil.rmtree(FRESH, ignore_errors=True)
os.makedirs(FRESH)
proc = boot(FRESH, False)
try:
    # a demo-seed style member (no email, no password) and a guest do not count as an owner
    db = sqlite3.connect(f"{FRESH}/parallax.db", timeout=10)
    db.execute("INSERT INTO users (id, handle, name, created_at) VALUES ('usr_seed1', 'seeded', 'Seeded', 1)")
    db.commit()
    db.close()
    s, out = Client().call("GET", "/api/auth/me")
    check("fresh: the session says sign-up is available for the first owner", out.get("openSignup") is True, str(out))

    def attempt(i):
        return Client().call("POST", "/api/auth/signup", {"email": f"first{i}@example.com", "password": PW, "name": f"First {i}"})[0]

    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        codes = list(pool.map(attempt, range(8)))
    check("fresh: exactly one of eight parallel sign-ups wins", codes.count(200) == 1 and codes.count(403) == 7, str(sorted(codes)))
    db = sqlite3.connect(f"{FRESH}/parallax.db", timeout=10)
    owners = db.execute("SELECT COUNT(*) FROM users WHERE password_hash IS NOT NULL").fetchone()[0]
    db.close()
    check("fresh: one account with a password exists", owners == 1, str(owners))
    s, out = Client().call("GET", "/api/auth/me")
    check("fresh: closed again once the owner exists", out.get("openSignup") is False, str(out))
    s, out = Client().call("POST", "/api/auth/guest")
    check("fresh: guests stay closed", s == 403, f"{s}")
    sole = Client()
    sole.call("POST", "/api/auth/login", {"email": f"first{codes.index(200)}@example.com", "password": PW})
    s, out = sole.call("DELETE", "/api/account", {"confirm": "DELETE", "password": PW})
    check("fresh: the only account cannot be deleted while the site is closed", s == 409 and code(out) == "last_account", f"{s} {out}")
    s, out = Client().call("POST", "/api/auth/signup", {"email": "stranger@example.com", "password": PW, "name": "Stranger"})
    check("fresh: a stranger still cannot sign up afterwards", s == 403, f"{s}")
finally:
    stop(proc)

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
