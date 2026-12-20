"""Nothing is sold: a member with a zero balance can generate everywhere, and the public shapes did not move.

Runner: own-server. `python3 tests/run.py tests/no_credits_server.py` calls this file as
`no_credits_server.py <app-root> <data-dir> <port>` and starts no server of its own.
A folder named `logs` must exist next to <data-dir>.

The test boots the production server twice: first as shipped (the credit switch is off), then with
PARALLAX_CREDITS_ENFORCED=1 to prove the switch still works. It zeroes a member's balance by writing
a ledger row straight into the database, as nothing in the app can do that any more.
"""
import http.cookiejar
import json
import os
import signal
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid

APP, DATA, PORT = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = f"http://127.0.0.1:{PORT}"
results = []

# The shapes an outside shop reads. Taken from the published build before this change.
QUOTE_KEYS = {"affordable", "available", "balance", "controls", "credits", "exact", "generations", "metered", "missingInputs", "modelId",
              "perGeneration", "promptMissing", "resultsPerGeneration", "values"}
GENERATION_KEYS = {"batchId", "cost", "count", "createdAt", "cursor", "error", "eta", "files", "finishedAt", "id", "inputs", "kind",
                   "modelId", "modelName", "output", "prompt", "startedAt", "status", "surface", "values"}
BALANCE_KEYS = {"balance", "credits", "plan"}
TOOLS = ["generate", "get_balance", "get_generation", "get_model", "list_files", "list_generations", "list_models", "quote"]


def check(name, ok, detail=""):
    ok = bool(ok)
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


class Member:
    def __init__(self):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None, headers=None):
        return send(self.opener, method, path, body, headers)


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
        return status, {"_text": payload[:200].decode("utf8", "replace")}


plain = urllib.request.build_opener()


def api(key, method, path, body=None):
    return send(plain, method, path, body, {"Authorization": f"Bearer {key}"})


def mcp(key, name, args):
    s, out = send(plain, "POST", "/api/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": args}},
                  {"Authorization": f"Bearer {key}", "MCP-Protocol-Version": "2025-11-25"})
    return s, out.get("result", {})


def err(out):
    return (out.get("error") or {}).get("code", "")


def boot(env_extra):
    env = dict(os.environ, TREG_MODE="mock", PARALLAX_DATA_DIR=DATA, **env_extra)
    env.pop("PARALLAX_CREDITS_ENFORCED", None) if "PARALLAX_CREDITS_ENFORCED" not in env_extra else None
    log = open(os.path.join(os.path.dirname(DATA), "logs", f"server-{len(env_extra)}.log"), "wb")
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


def zero_balance(user_id):
    db = sqlite3.connect(f"{DATA}/parallax.db", timeout=10)
    try:
        total = db.execute("SELECT COALESCE(SUM(amount), 0) FROM ledger WHERE user_id = ?", (user_id,)).fetchone()[0]
        db.execute("INSERT INTO ledger (user_id, kind, amount, job_id, note, created_at) VALUES (?, 'adjust', ?, NULL, 'test: empty the balance', ?)",
                   (user_id, -total, int(time.time() * 1000)))
        db.commit()
    finally:
        db.close()


def ledger_rows(user_id):
    db = sqlite3.connect(f"{DATA}/parallax.db", timeout=10)
    try:
        return db.execute("SELECT COUNT(*) FROM ledger WHERE user_id = ?", (user_id,)).fetchone()[0]
    finally:
        db.close()


def wait_job(m, jid, seconds=60):
    j = {}
    for _ in range(seconds * 2):
        _, out = m.call("GET", f"/api/jobs/{jid}")
        j = out.get("job", {})
        if j.get("status") in ("succeeded", "failed", "canceled"):
            break
        time.sleep(0.5)
    return j


def signup():
    m = Member()
    s, out = m.call("POST", "/api/auth/signup", {"email": f"nc-{uuid.uuid4().hex[:8]}@example.com", "password": "correct horse battery", "name": "Zero"})
    return m, out["user"]["id"]


def balance(m):
    return m.call("GET", "/api/auth/me")[1].get("balance")


# ============================ the server as shipped =============================
proc = boot({})
try:
    m, uid = signup()
    zero_balance(uid)
    check("setup: the member has nothing in the ledger sum", balance(m) == 0, str(balance(m)))
    rows0 = ledger_rows(uid)

    # --- the web studios ---------------------------------------------------------
    s, out = m.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "a lighthouse in fog", "count": 2})
    jobs = out.get("jobs", [])
    check("web: a zero balance generates", s == 200 and len(jobs) >= 1, f"{s} {str(out)[:160]}")
    done = [wait_job(m, j["id"]) for j in jobs]
    check("web: every job finished", all(j.get("status") == "succeeded" for j in done), str([j.get("status") for j in done]))
    check("web: the ledger did not move and there is no refund", ledger_rows(uid) == rows0 and balance(m) == 0, f"rows {rows0} -> {ledger_rows(uid)}, balance {balance(m)}")
    check("web: no insufficient-credits answer exists", err(out) != "insufficient_credits")
    real = sqlite3.connect(f"{DATA}/parallax.db", timeout=10)
    cols = [r[1] for r in real.execute("PRAGMA table_info(jobs)")]
    real.close()
    check("web: the real cost column is still there", "provider_cost_micro" in cols and "est_usd" in cols, str(cols)[:200])

    # --- the public REST API and MCP ---------------------------------------------
    s, out = m.call("POST", "/api/developer/keys", {"name": "shop", "scopes": ["read", "generate"]})
    key = out.get("secret", "")
    check("api: key created", s == 201 and key.startswith("pxk_"), f"{s}")
    s, q = api(key, "POST", "/api/v1/quote", {"modelId": "flux-schnell", "prompt": "a kite", "count": 1})
    check("api: quote keeps its exact shape", s == 200 and set(q) == QUOTE_KEYS, f"{s} {sorted(set(q) ^ QUOTE_KEYS)}")
    check("api: quote still prices and says a zero balance can pay", q.get("credits", 0) > 0 and q.get("affordable") is True and q.get("balance") == 0, str(q)[:200])
    s, g = api(key, "POST", "/api/v1/generations", {"modelId": "flux-schnell", "prompt": "a kite", "count": 1})
    gen = (g.get("generations") or [{}])[0]
    check("api: a zero balance generates", s == 201 and gen.get("id"), f"{s} {str(g)[:160]}")
    check("api: generation keeps its exact shape", set(gen) == GENERATION_KEYS and set(g) == {"generations", "balance"}, f"{sorted(set(gen) ^ GENERATION_KEYS)} {sorted(g)}")
    check("api: cost field still reports the quoted amount", isinstance(gen.get("cost"), int) and gen["cost"] > 0, str(gen.get("cost")))
    s, b = api(key, "GET", "/api/v1/balance")
    check("api: balance keeps its exact shape", s == 200 and set(b) == BALANCE_KEYS and b["balance"] == 0, f"{s} {b}")
    s, t = send(plain, "POST", "/api/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}, {"Authorization": f"Bearer {key}", "MCP-Protocol-Version": "2025-11-25"})
    names = sorted(x["name"] for x in t.get("result", {}).get("tools", []))
    check("mcp: the same eight tools", names == TOOLS, str(names))
    s, r = mcp(key, "quote", {"modelId": "flux-schnell", "prompt": "a kite"})
    check("mcp: quote keeps its exact shape", set(r.get("structuredContent", {})) == QUOTE_KEYS and r["structuredContent"]["affordable"] is True, str(r)[:200])
    s, r = mcp(key, "generate", {"modelId": "flux-schnell", "prompt": "a kite"})
    check("mcp: a zero balance generates, shape kept", set(r.get("structuredContent", {})) == {"generations"} and set(r["structuredContent"]["generations"][0]) == GENERATION_KEYS, str(r)[:200])
    s, r = mcp(key, "get_balance", {})
    check("mcp: get_balance keeps its exact shape", set(r.get("structuredContent", {})) == BALANCE_KEYS, str(r)[:200])
    time.sleep(3)

    # --- cinema batch ---------------------------------------------------------------
    s, out = m.call("POST", "/api/cinema/projects", {"title": "Zero", "aspect": "16:9"})
    pid = out.get("project", {}).get("id")
    s, board = m.call("GET", f"/api/cinema/projects/{pid}")
    scene = board.get("scenes", [{}])[0].get("id")
    for i in range(3):
        m.call("POST", f"/api/cinema/scenes/{scene}/shots", {"action": f"Waves, take {i}", "size": "wide", "duration": 2})
    s, out = m.call("GET", f"/api/cinema/projects/{pid}/batch?modelId=flux-schnell")
    quote = out.get("quote", {})
    check("batch: a zero balance can afford the batch", s == 200 and quote.get("count") == 3 and quote.get("affordable") is True and quote.get("total", 0) > 0, f"{s} {str(quote)[:200]}")
    s, out = m.call("POST", f"/api/cinema/projects/{pid}/batch", {"modelId": "flux-schnell", "expectedTotal": quote.get("total")})
    bid = out.get("batch", {}).get("id")
    check("batch: started on a zero balance", s == 200 and bid, f"{s} {str(out)[:160]}")
    deadline = time.time() + 90
    while time.time() < deadline:
        _, out = m.call("GET", f"/api/cinema/batches/{bid}")
        b = out.get("batch", {})
        if b.get("status") == "done" and b["counts"]["finished"] + b["counts"]["failed"] == b["counts"]["total"]:
            break
        time.sleep(0.5)
    counts = out.get("batch", {}).get("counts", {})
    check("batch: every still was made, none refused for credits", counts.get("finished") == 3 and counts.get("failed") == 0, str(counts))

    # --- ads studio -----------------------------------------------------------------
    s, out = m.call("POST", "/api/ads/products", {"name": "Ember Candle", "description": "A soy candle", "benefits": ["clean wax"]})
    product = out.get("product", {}).get("id")
    s, out = m.call("POST", "/api/ads/campaigns", {"name": "Zero", "productId": product, "formats": ["hero-shot"], "variations": 1})
    cid = out.get("campaign", {}).get("id")
    s, out = m.call("GET", f"/api/ads/campaigns/{cid}/quote")
    quote = out.get("quote", {})
    check("ads: the quote says a zero balance is enough", s == 200 and quote.get("enough") is True and quote.get("total", 0) > 0, f"{s} {str(quote)[:160]}")
    s, out = m.call("POST", f"/api/ads/campaigns/{cid}/run", {"expectedCost": quote.get("total")})
    check("ads: the campaign runs on a zero balance", s == 200 and out.get("campaign", {}).get("status") == "running", f"{s} {str(out)[:160]}")
    for _ in range(120):
        _, out = m.call("GET", f"/api/ads/campaigns/{cid}")
        if out.get("campaign", {}).get("status") == "done":
            break
        time.sleep(0.5)
    items = [it for g in out.get("campaign", {}).get("groups", []) for it in g["items"]]
    check("ads: every ad was made", items and all(i["status"] == "succeeded" for i in items), str([i["status"] for i in items]))

    # --- notices and old routes ---------------------------------------------------
    _, notes = m.call("GET", "/api/notifications?limit=50")
    check("notices: no low-credit notice for a zero balance", not any(n["kind"] in ("credits_low", "plan") for n in notes.get("notices", [])), str([n["kind"] for n in notes.get("notices", [])]))
    _, prefs = m.call("GET", "/api/notifications/preferences")
    check("notices: the credit kinds are not offered", not any(p["kind"] in ("credits_low", "plan") for p in prefs.get("preferences", prefs.get("kinds", []))), str(prefs)[:200])
    for path in ("/api/wallet", "/api/billing/plans", "/api/billing/subscription", "/api/account/referral"):
        s, _ = m.call("GET", path)
        check(f"old route {path} is gone", s == 404, str(s))
    s, out = m.call("GET", "/api/account")
    check("account: no subscription block any more", s == 200 and "subscription" not in out, str(sorted(out))[:200])
    _, contests = m.call("GET", "/api/community/contests")
    check("contests: no prize talks about credits", "credit" not in json.dumps(contests).lower() and "crédit" not in json.dumps(contests).lower(), json.dumps(contests)[:200])
finally:
    stop(proc)

# ============================ the switch turned on ==============================
proc = boot({"PARALLAX_CREDITS_ENFORCED": "1"})
try:
    m, uid = signup()
    zero_balance(uid)
    s, out = m.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "a lighthouse"})
    check("switch on: a zero balance is refused with the old code", s == 402 and err(out) == "insufficient_credits", f"{s} {str(out)[:160]}")
    s, out = m.call("POST", "/api/developer/keys", {"name": "shop", "scopes": ["read", "generate"]})
    key = out.get("secret", "")
    s, q = api(key, "POST", "/api/v1/quote", {"modelId": "flux-schnell", "prompt": "a kite"})
    check("switch on: quote says it is not affordable", s == 200 and q.get("affordable") is False, str(q)[:160])
    s, g = api(key, "POST", "/api/v1/generations", {"modelId": "flux-schnell", "prompt": "a kite"})
    check("switch on: the API refuses with 402", s == 402 and err(g) == "insufficient_credits", f"{s} {str(g)[:120]}")
finally:
    stop(proc)

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
