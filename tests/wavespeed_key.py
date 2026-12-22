"""WaveSpeed, on the member's own key: key storage and test button, the «· WaveSpeed» models,
the public API a shop uses, restart safety, errors, and where the key may and may not go.

Runner: own-server. `python3 tests/run.py tests/wavespeed_key.py` calls this file as
`wavespeed_key.py <app-root> <data-dir> <port>` and starts no server of its own.
A folder named `logs` must exist next to <data-dir>.

The app runs in live mode against local fakes (gateway, Google, WaveSpeed API and a separate file
host). No real service and no real key is involved.
"""
import base64
import http.cookiejar
import http.server
import json
import os
import re
import shutil
import signal
import sqlite3
import struct
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid
import zlib

APP, DATA, PORT = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = f"http://127.0.0.1:{PORT}"
LOGS = os.path.join(os.path.dirname(DATA), "logs")
results = []

WS_KEY = "ws_live_TESTKEY_EEEEEEEEEEEEEEEEEEEE_7f3a"
WS_BAD = "ws_bad_BADBADBADBADBADBADBADBADBADBAD"
GOOGLE_KEY = "AIzaSyTESTKEYGGGGGGGGGGGGGGGGGGGGGGG9x8y"


def check(name, ok, detail=""):
    ok = bool(ok)
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


def png():
    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    raw = b"".join(b"\x00" + b"\x20\x80\xe0" * 8 for _ in range(8))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 8, 8, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


PNG = png()


def wav(seconds=3, rate=8000):
    n = seconds * rate
    data = b"\x00\x00" * n
    return b"RIFF" + struct.pack("<I", 36 + len(data)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, rate, rate * 2, 2, 16) + b"data" + struct.pack("<I", len(data)) + data


WAV = wav(3)
with open(os.path.join(APP, "mock-media", "video-9x16-a.mp4"), "rb") as f:
    MP4 = f.read()

# Reentrant: several checks take `lock` and also call `api_calls`, which takes it too.
lock = threading.RLock()
WS = {"calls": [], "n": 0, "polls": {}, "hold": False, "rate_left": 0, "kinds": {}}
FILES = {"calls": [], "puts": []}
GOOGLE = {"calls": []}
GATEWAY = {"calls": []}


class Base(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def body(self):
        n = int(self.headers.get("content-length") or 0)
        return self.rfile.read(n) if n else b""

    def reply(self, status, obj=None, raw=None, ctype="application/json"):
        data = raw if raw is not None else json.dumps(obj if obj is not None else {}).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class Files(Base):
    def do_PUT(self):
        data = self.body()
        with lock:
            FILES["puts"].append({"path": self.path, "auth": self.headers.get("Authorization"), "size": len(data), "data": data, "ctype": self.headers.get("Content-Type")})
        self.reply(200, {})

    def do_GET(self):
        with lock:
            FILES["calls"].append({"path": self.path, "auth": self.headers.get("Authorization")})
        if self.path.endswith(".mp4"):
            return self.reply(200, raw=MP4, ctype="video/mp4")
        if self.path.endswith(".wav"):
            return self.reply(200, raw=WAV, ctype="audio/wav")
        self.reply(200, raw=PNG, ctype="image/png")


class WaveSpeed(Base):
    def rec(self, body):
        with lock:
            WS["calls"].append({"method": self.command, "path": self.path, "auth": self.headers.get("Authorization"), "body": body.decode("utf8", "replace")})

    def authed(self):
        return self.headers.get("Authorization") == f"Bearer {WS_KEY}"

    def do_GET(self):
        self.rec(b"")
        if not self.authed():
            return self.reply(401, {"code": 401, "message": "Invalid API key"})
        if self.path == "/api/v3/balance":
            return self.reply(200, {"code": 200, "message": "success", "data": {"balance": 50.25}})
        m = re.match(r"^/api/v3/predictions/(pred_\d+)/result$", self.path)
        if m:
            pid = m.group(1)
            with lock:
                WS["polls"][pid] = WS["polls"].get(pid, 0) + 1
                n, held, kind = WS["polls"][pid], WS["hold"], WS["kinds"].get(pid, {})
            if kind.get("mod"):
                return self.reply(200, {"code": 200, "message": "success", "data": {"id": pid, "status": "failed", "code": 1200, "error": "The content contains sensitive information."}})
            if held or n < 2:
                return self.reply(200, {"code": 200, "message": "success", "data": {"id": pid, "status": "processing", "outputs": []}})
            ext = "mp4" if kind.get("video") else "wav" if kind.get("audio") else "png"
            done = {"id": pid, "status": "completed", "outputs": [f"http://127.0.0.1:{FILES_PORT}/out/{pid}.{ext}"]}
            if kind.get("timing"):
                # The real shape (a call on 21/12/2026): one object with the audio link and the same alignment twice.
                al = {"characters": list("Hola mundo"), "character_start_times_seconds": [i * 0.1 for i in range(10)], "character_end_times_seconds": [(i + 1) * 0.1 for i in range(10)]}
                done["outputs"] = [{"audio": done["outputs"][0], "alignment": al, "normalized_alignment": dict(al)}]
            return self.reply(200, {"code": 200, "message": "success", "data": done})
        self.reply(404, {"code": 404, "message": "nope"})

    def do_POST(self):
        body = self.body()
        self.rec(body)
        if not self.authed():
            return self.reply(401, {"code": 401, "message": "Invalid API key"})
        text = body.decode("utf8", "replace")
        if self.path == "/api/v3/media/uploads":
            with lock:
                WS["n"] += 1
                n = WS["n"]
            return self.reply(200, {"code": 200, "message": "success", "data": {"type": "image", "download_url": f"http://127.0.0.1:{FILES_PORT}/files/up{n}.png", "filename": f"up{n}.png", "size": 1, "upload": {"method": "PUT", "url": f"http://127.0.0.1:{FILES_PORT}/put/up{n}", "headers": {"Content-Type": "image/png"}}}})
        if "[nobalance]" in text:
            return self.reply(400, {"code": 1407, "message": "insufficient_credits"})
        if "[rate]" in text:
            with lock:
                left = WS["rate_left"]
                if left > 0:
                    WS["rate_left"] -= 1
            if left > 0:
                return self.reply(429, {"code": 429, "message": "rate limit"})
        if "[nomodel]" in text:
            return self.reply(404, {"code": 404, "message": "model not found"})
        if self.path.startswith("/api/v3/") and self.path.count("/") >= 4:
            with lock:
                WS["n"] += 1
                pid = f"pred_{WS['n']}"
                WS["kinds"][pid] = {"video": "video" in self.path or "infinitetalk" in self.path or "/sync/" in self.path, "audio": "speech" in self.path or "music" in self.path or "elevenlabs" in self.path, "timing": "eleven-v3/timing" in self.path, "mod": "[mod]" in text}
            return self.reply(200, {"code": 200, "message": "success", "data": {"id": pid, "model": self.path[8:], "status": "created", "urls": {"get": f"/api/v3/predictions/{pid}/result"}}})
        self.reply(404, {"code": 404, "message": "nope"})


class Recorder(Base):
    store = None

    def any(self):
        data = self.body()
        with lock:
            self.store["calls"].append({"path": self.path, "headers": {k.lower(): v for k, v in self.headers.items()}, "body": data.decode("utf8", "replace")})
        self.reply(503, {"error": "not here"})

    do_GET = do_POST = any


class GoogleFake(Recorder):
    store = GOOGLE


class GatewayFake(Recorder):
    store = GATEWAY


def serve(handler):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


FILES_PORT = serve(Files)
WS_PORT = serve(WaveSpeed)
GOOGLE_PORT = serve(GoogleFake)
GATEWAY_PORT = serve(GatewayFake)


def boot(log, **extra):
    # A production build ignores the test base-URL override unless the data folder holds the harness marker.
    os.makedirs(DATA, exist_ok=True)
    open(os.path.join(DATA, ".parallax-test-harness"), "w").close()
    env = {k: v for k, v in os.environ.items() if not k.endswith(("_API_KEY", "_TOKEN"))}
    env.pop("PARALLAX_SECRETS_KEY", None)
    env.update(
        TREG_MODE="live", TREG_TOKEN="gateway-secret-token", TREG_BASE_URL=f"http://127.0.0.1:{GATEWAY_PORT}", TREG_DAILY_BUDGET_USD="100000", PARALLAX_OPEN_SIGNUP="1",
        PARALLAX_GOOGLE_BASE_URL=f"http://127.0.0.1:{GOOGLE_PORT}", PARALLAX_WAVESPEED_BASE_URL=f"http://127.0.0.1:{WS_PORT}", PARALLAX_ALLOW_TEST_GOOGLE="1",
        PARALLAX_DATA_DIR=DATA, PARALLAX_DEMO_BILLING="1", SUPER_MODE="mock",
    )
    env.update(extra)
    return subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-p", PORT], cwd=APP, env=env, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)


def stop(proc, sig=signal.SIGTERM):
    try:
        os.killpg(proc.pid, sig)
    except ProcessLookupError:
        pass
    proc.wait()


def wait_port(up=True):
    for _ in range(160):
        try:
            urllib.request.urlopen(BASE + "/api/auth/me", timeout=2).read()
            if up:
                return True
        except urllib.error.HTTPError:
            if up:
                return True
        except Exception:
            if not up:
                return True
        time.sleep(0.25)
    return False


class Member:
    def __init__(self):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def raw(self, method, path, data=None, headers=None):
        req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers or {})
        try:
            with self.opener.open(req, timeout=60) as res:
                return res.status, res.read(), dict(res.headers)
        except urllib.error.HTTPError as err:
            return err.code, err.read(), dict(err.headers)

    def call(self, method, path, body=None, headers=None):
        h = dict(headers or {})
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        status, raw, _ = self.raw(method, path, data, h)
        try:
            return status, json.loads(raw or b"{}"), raw.decode("utf8", "replace")
        except ValueError:
            return status, {}, raw.decode("utf8", "replace")

    def generate(self, model, prompt, **more):
        s, out, raw = self.call("POST", "/api/jobs", {"modelId": model, "prompt": prompt, **more})
        assert s == 200, (s, raw[:200])
        return out["jobs"][0]["id"]

    def wait(self, job_id, secs=120):
        end = time.time() + secs
        job = {}
        while time.time() < end:
            _, out, _ = self.call("GET", f"/api/jobs/{job_id}")
            job = out.get("job", {})
            if job.get("status") in ("succeeded", "failed", "canceled"):
                return job
            time.sleep(0.5)
        return job


def member(account=True):
    m = Member()
    if account:
        s, out, _ = m.call("POST", "/api/auth/signup", {"email": f"ws-{uuid.uuid4().hex[:8]}@example.com", "password": "correct horse battery", "name": "Test Maker"})
    else:
        s, out, _ = m.call("POST", "/api/auth/guest")
    assert s == 200, out
    return m


def bearer(secret):
    return {"Authorization": f"Bearer {secret}"}


def multipart(name, filename, ctype, data):
    boundary = "----pxtest" + uuid.uuid4().hex
    body = f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + data + f"\r\n--{boundary}--\r\n".encode()
    return body, {"Content-Type": f"multipart/form-data; boundary={boundary}"}


def db_rows(sql, *args):
    db = sqlite3.connect(f"file:{DATA}/parallax.db?mode=ro", uri=True, timeout=5)
    try:
        return db.execute(sql, args).fetchall()
    finally:
        db.close()


def api_calls(path_part):
    with lock:
        return [c for c in WS["calls"] if path_part in c["path"] and c["method"] == "POST"]


shutil.rmtree(DATA, ignore_errors=True)
os.makedirs(DATA)
log_path = os.path.join(LOGS, "wavespeed-key.log")
log = open(log_path, "w")
app = boot(log)
check("server up", wait_port())

E, G = member(), member()

# ------------------------------------------------------------------ save / mask / test / remove
s, out, _ = E.call("GET", "/api/account/ai-keys")
check("both providers listed, none connected", s == 200 and out["providers"]["wavespeed"]["connected"] is False and out["providers"]["google"]["connected"] is False, str(out))
s, out, _ = E.call("PUT", "/api/account/ai-keys/nope", {"key": WS_KEY})
check("unknown provider is refused", s == 404, str(s))
s, out, raw = E.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_KEY})
check("save: connected, last 4 only", s == 200 and out.get("last4") == WS_KEY[-4:] and WS_KEY not in raw, raw)
rows = db_rows("SELECT provider, secret FROM member_provider_keys")
check("ciphertext at rest, tagged with the provider", len(rows) == 1 and rows[0][0] == "wavespeed" and WS_KEY not in rows[0][1], str(rows)[:80])
s, out, raw = E.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_KEY}, headers={"Origin": "http://evil.example"})
check("save refuses a cross-site request", s == 403, str(s))
s, out, raw = E.call("POST", "/api/account/ai-keys/wavespeed/test")
check("test: free balance call, shown as money in the WaveSpeed account", s == 200 and out.get("ok") is True and "50.25" in out.get("message", "") and "cuenta de WaveSpeed" in out["message"] and "no créditos de Parallax" in out["message"], raw[:300])
with lock:
    bal = [c for c in WS["calls"] if c["path"] == "/api/v3/balance"]
check("test: GET /api/v3/balance with the key in the Authorization header only", len(bal) == 1 and bal[0]["auth"] == f"Bearer {WS_KEY}" and "key" not in bal[0]["path"])

G.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_BAD})
s, out, raw = G.call("POST", "/api/account/ai-keys/wavespeed/test")
check("test: an invalid key says so plainly", out.get("ok") is False and re.search(r"no reconoce", out.get("message", "")), raw[:300])
G.call("DELETE", "/api/account/ai-keys/wavespeed")
s, out, _ = G.call("GET", "/api/account/ai-keys/wavespeed")
check("remove: not connected", out.get("connected") is False)

# the same key under another provider's name must not open (provider is in the seal)
db = sqlite3.connect(f"{DATA}/parallax.db", timeout=5)
db.execute("INSERT INTO member_provider_keys (user_id, provider, secret, last4, created_at, updated_at) SELECT user_id, 'google', secret, last4, created_at, updated_at FROM member_provider_keys WHERE provider = 'wavespeed'")
db.commit()
db.close()
s, out, raw = E.call("POST", "/api/account/ai-keys/google/test")
check("a sealed key copied to another provider cannot be opened", out.get("ok") is False and WS_KEY not in raw, raw[:200])
E.call("DELETE", "/api/account/ai-keys/google")

# ------------------------------------------------------------------ the models and who can see them
e_pxk = E.call("POST", "/api/developer/keys", {"name": "t"})[1].get("secret", "")
F = member()
f_pxk = F.call("POST", "/api/developer/keys", {"name": "t"})[1].get("secret", "")
shop = Member()
H = bearer(e_pxk)
HF = bearer(f_pxk)
check("developer keys", e_pxk.startswith("pxk_") and f_pxk.startswith("pxk_"))

s, out, raw = shop.call("GET", "/api/v1/models", headers=H)
by = {m["id"]: m for m in out.get("models", [])}
check("API list: the three WaveSpeed models are there, available, named with WaveSpeed", all(i in by and by[i]["status"] == "available" and "WaveSpeed" in by[i]["name"] for i in ("wavespeed-seedream-5.5", "wavespeed-minimax-h3", "wavespeed-wan-3.0")), str(list(by)[:30]))
s, out, raw = shop.call("GET", "/api/v1/models", headers=HF)
byf = {m["id"]: m for m in out.get("models", [])}
check("API list for a member without the key: offline, with a pointer to settings", byf["wavespeed-wan-3.0"]["status"] == "offline" and "Configuración" in (byf["wavespeed-wan-3.0"]["statusNote"] or ""), str(byf.get("wavespeed-wan-3.0")))
check("API list shape is the same as for other models", set(by["wavespeed-wan-3.0"]) == set(by["nano-banana-2"]), f"{sorted(by['wavespeed-wan-3.0'])} vs {sorted(by['nano-banana-2'])}")

s, out, raw = F.call("POST", "/api/jobs", {"modelId": "wavespeed-seedream-5.5", "prompt": "a kite"})
check("no key: the web refuses with a pointer to settings", s == 403 and out["error"]["code"] == "provider_key_required" and "Configuración" in out["error"]["message"], raw[:200])
s, out, raw = shop.call("POST", "/api/v1/generations", {"modelId": "wavespeed-wan-3.0", "prompt": "a kite"}, headers=HF)
check("no key: the REST API refuses too", s == 403 and out["error"]["code"] == "provider_key_required", raw[:200])
check("no key: nothing reached WaveSpeed", not api_calls("/api/v3/bytedance") and not api_calls("/api/v3/alibaba"))

for model in ("wavespeed-seedream-5.5", "wavespeed-minimax-h3", "wavespeed-wan-3.0"):
    s, out, raw = shop.call("GET", f"/api/v1/models/{model}", headers=H)
    m = out.get("model", {})
    ctl = {c["id"]: c for c in m.get("controls", [])}
    slots = {x["id"]: x for x in m.get("slots", [])}
    ok = s == 200 and {"id", "kind", "name", "slots", "controls", "prompt", "batch"} <= set(m)
    if model == "wavespeed-seedream-5.5":
        ok = ok and "refs" in slots and slots["refs"]["max"] >= 3 and slots["refs"]["accept"] == ["image"] and {"aspect", "resolution"} <= set(ctl)
    else:
        ok = ok and "start" in slots and slots["start"]["max"] == 1 and "end" in slots and {"duration", "resolution"} <= set(ctl)
    if model == "wavespeed-wan-3.0":
        ok = ok and {"aspect", "audio"} <= set(ctl) and "9:16" in [o["value"] for o in ctl["aspect"]["options"]]
    check(f"API model {model}: slots and control ids as the shop expects", ok, raw[:200])

_, mm, _ = shop.call("GET", "/api/v1/models/wavespeed-minimax-h3", headers=H)
check("MiniMax H3 says in its text that a first frame sets the shape and the chosen aspect does not apply", "no se aplica" in mm["model"]["tagline"] and "formato de esa imagen" in mm["model"]["tagline"], mm["model"]["tagline"][:160])

# ------------------------------------------------------------------ the shop's sequence: image with refs
def sequence(model, slot, values, kind, expect_path, expect_in_body, ctype_prefix):
    s, out, raw = shop.call("GET", "/api/v1/models", headers=H)
    ids = [m["id"] for m in out.get("models", [])]
    s2, mod, _ = shop.call("GET", f"/api/v1/models/{model}", headers=H)
    body, h = multipart("file", "photo.png", "image/png", PNG)
    s3, rawb, _ = shop.raw("POST", "/api/v1/files", body, {**h, **H})
    fid = json.loads(rawb)["file"]["id"] if s3 == 201 else None
    q1 = shop.call("POST", "/api/v1/quote", {"modelId": model, "prompt": "p", "inputs": {slot: [fid]}, "values": values}, headers=H)
    q2 = shop.call("POST", "/api/v1/quote", {"modelId": "nano-banana-2", "prompt": "p"}, headers=H)
    with lock:
        before = len(WS["calls"])
    s4, gen, raw4 = shop.call("POST", "/api/v1/generations", {"modelId": model, "prompt": f"shop {kind}", "inputs": {slot: [fid]}, "values": values}, headers=H)
    gid = (gen.get("generations") or [{}])[0].get("id")
    final = {}
    end = time.time() + 120
    while gid and time.time() < end:
        final = shop.call("GET", f"/api/v1/generations/{gid}", headers=H)[1].get("generation", {})
        if final.get("status") in ("succeeded", "failed"):
            break
        time.sleep(0.5)
    files = final.get("files", [])
    content = b""
    if files:
        sc, content, hdr = shop.raw("GET", files[0]["url"], headers=H)
    with lock:
        mine = [c for c in WS["calls"][before:] if c["method"] == "POST"]
    sub = [c for c in mine if c["path"] == expect_path]
    check(f"shop sequence ({kind}): models, model, file upload", model in ids and s2 == 200 and s3 == 201 and fid, f"{s} {s2} {s3}")
    check(f"shop sequence ({kind}): quote answers 200 with the usual shape (plus the optional estimated_usd on WaveSpeed models)", q1[0] == 200 and q2[0] == 200 and set(q1[1]) - {"estimated_usd", "estimated_usd_per_generation"} == set(q2[1]) and "estimated_usd" not in q2[1] and isinstance(q1[1].get("estimated_usd"), (int, float)) and q1[1]["estimated_usd"] > 0, f"{q1[0]} {sorted(set(q2[1]) ^ set(q1[1]))}")
    check(f"shop sequence ({kind}): generation accepted", s4 in (200, 201, 202) and gid, f"{s4} {raw4[:150]}")
    check(f"shop sequence ({kind}): succeeded with a file of the right kind", final.get("status") == "succeeded" and files and files[0]["mime"].startswith(ctype_prefix), f"{final.get('status')} {final.get('error')} {files[:1]}")
    magic_ok = content[:8] == b"\x89PNG\r\n\x1a\n" if kind.startswith("image") else content[4:8] == b"ftyp"
    check(f"shop sequence ({kind}): file downloads and is recognisable from its first bytes", magic_ok and len(content) > 50, f"{len(content)} {content[:12]!r}")
    check(f"shop sequence ({kind}): called the right WaveSpeed endpoint once", len(sub) == 1, f"{[c['path'] for c in mine]}")
    sent = json.loads(sub[0]["body"]) if sub else {}
    check(f"shop sequence ({kind}): body as the docs ask", expect_in_body(sent), json.dumps(sent)[:300])
    return sent, fid


sent, fid = sequence(
    "wavespeed-seedream-5.5", "refs", {"aspect": "1:1", "resolution": "1k"}, "image with refs", "/api/v3/bytedance/seedream-v5.5/edit",
    lambda b: isinstance(b.get("images"), list) and len(b["images"]) == 1 and b["images"][0].startswith(f"http://127.0.0.1:{FILES_PORT}/files/") and b.get("resolution") == "1k" and b.get("aspect_ratio") == "1:1" and "asset:" not in json.dumps(b),
    "image/",
)
with lock:
    puts = list(FILES["puts"])
check("photo went to WaveSpeed's own upload (ticket, then PUT), byte for byte, without the key", len(puts) >= 1 and puts[0]["data"] == PNG and all(p["auth"] is None for p in puts), str([(p["size"], p["auth"]) for p in puts]))
check("no public link of ours was ever given for the photo", not any("/api/v1/files" in c["body"] or "127.0.0.1:" + PORT in c["body"] for c in WS["calls"]))

sent, vfid = sequence(
    "wavespeed-wan-3.0", "start", {"aspect": "9:16", "duration": 5, "resolution": "720p", "audio": True}, "video with start", "/api/v3/alibaba/wan-3.0/image-to-video",
    lambda b: b.get("image", "").startswith(f"http://127.0.0.1:{FILES_PORT}/files/") and b.get("aspect_ratio") == "9:16" and b.get("duration") == 5 and b.get("generate_audio") is True and "[" not in b.get("resolution", "["),
    "video/",
)

# text-only calls pick the text endpoints, and omitted values fall back to defaults
t1 = E.wait(E.generate("wavespeed-seedream-5.5", "plain image"))
t1b = [json.loads(c["body"]) for c in api_calls("/api/v3/bytedance/seedream-v5.5") if c["path"].endswith("seedream-v5.5")][-1]
check("image, no refs: text-to-image endpoint, defaults filled in", t1.get("status") == "succeeded" and t1b.get("resolution") == "1k" and t1b.get("aspect_ratio") == "1:1" and "images" not in t1b, json.dumps(t1b))
t2 = E.wait(E.generate("wavespeed-wan-3.0", "vertical", values={"aspect": "9:16"}))
t2b = json.loads(api_calls("/api/v3/alibaba/wan-3.0/text-to-video")[-1]["body"])
check("wan text-to-video, vertical 9:16", t2.get("status") == "succeeded" and t2b.get("aspect_ratio") == "9:16" and t2b.get("duration") == 5 and t2b.get("resolution") == "720p", json.dumps(t2b))
t3 = E.wait(E.generate("wavespeed-minimax-h3", "minimax vertical", values={"aspect": "9:16", "duration": 6}))
t3b = json.loads(api_calls("/api/v3/minimax/h3/text-to-video")[-1]["body"])
check("minimax text-to-video, vertical 9:16", t3.get("status") == "succeeded" and t3b.get("aspect_ratio") == "9:16" and t3b.get("duration") == 6 and t3b.get("resolution") == "768p", json.dumps(t3b))
body_, h_ = multipart("file", "p.png", "image/png", PNG)
e_fid = json.loads(E.raw("POST", "/api/v1/files", body_, {**h_, **H})[1])["file"]["id"]
t4 = E.call("POST", "/api/jobs", {"modelId": "wavespeed-minimax-h3", "prompt": "from a photo", "values": {"aspect": "9:16"}, "inputs": {"start": [e_fid]}})
t4j = E.wait(t4[1]["jobs"][0]["id"]) if t4[0] == 200 else {}
t4b = json.loads(api_calls("/api/v3/minimax/h3/image-to-video")[-1]["body"]) if api_calls("/api/v3/minimax/h3/image-to-video") else {}
check("minimax image-to-video: aspect accepted without error and not sent", t4[0] == 200 and t4j.get("status") == "succeeded" and "aspect_ratio" not in t4b and t4b.get("image", "").startswith("http"), json.dumps(t4b)[:200])
jobs = db_rows("SELECT provider_cost_micro, endpoint, treg_call_id FROM jobs WHERE endpoint LIKE 'wavespeed.%'")
check("job rows: cost left empty (not documented), prediction id saved", jobs and all(r[0] is None and str(r[2]).startswith("wsp:") for r in jobs), str(jobs[:3]))

# ------------------------------------------------------------------ real money: estimate before generating, daily dollar cap
def quote_usd(model, values=None, count=1, inputs=None, who=None):
    s, out, raw = (who or shop).call("POST", "/api/v1/quote", {"modelId": model, "prompt": "p", "values": values or {}, "count": count, **({"inputs": inputs} if inputs else {})}, headers=H)
    return s, out


s, q = quote_usd("wavespeed-minimax-h3", {"duration": 5, "resolution": "768p"})
check("estimate: MiniMax H3 5 s at 768p is US$ 0.50 (published US$ 0.10 a second)", s == 200 and q.get("estimated_usd") == 0.5 and q.get("estimated_usd_per_generation") == 0.5, str(q)[:200])
s, q = quote_usd("wavespeed-minimax-h3", {"duration": 5, "resolution": "2k"})
check("estimate: MiniMax H3 5 s at 2k is US$ 0.70", q.get("estimated_usd") == 0.7, str(q)[:200])
s, q = quote_usd("wavespeed-minimax-h3", {"duration": 5, "resolution": "768p"}, count=3)
check("estimate: three results are three times one, and the quote's other fields did not change", q.get("estimated_usd") == 1.5 and q.get("generations") == 3 and "credits" in q and "affordable" in q, str(q)[:200])
s, q = quote_usd("wavespeed-wan-3.0", {"duration": 10, "resolution": "1080p"})
check("estimate: Wan 3.0 10 s at 1080p is US$ 1.80", q.get("estimated_usd") == 1.8, str(q)[:160])
s, q = quote_usd("wavespeed-seedream-5.5", {"resolution": "2k"})
check("estimate: Seedream 5.5 at 2k is US$ 0.03325", q.get("estimated_usd") == 0.03325, str(q)[:160])
s, q = quote_usd("nano-banana-2")
check("estimate: a gateway model has no estimated_usd at all", s == 200 and "estimated_usd" not in q and "estimated_usd_per_generation" not in q, str(q)[:200])

# no dollar cap: the owner never asked for one. Nor a daily count: usage is shown as information.
K = member()
K.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_KEY})
s, st, _ = K.call("GET", "/api/account/ai-keys/wavespeed")
check("no cap: the card carries no limits, only usage", "limits" not in st and st["usage"] == {"images": 0, "videos": 0, "usd": 0}, str(st)[:200])
with lock:
    k_before = len(api_calls("/api/v3/minimax/h3/text-to-video"))
# six videos at US$ 0.50 = US$ 3.00, then a seventh at US$ 0.70
sent = [K.call("POST", "/api/jobs", {"modelId": "wavespeed-minimax-h3", "prompt": f"nocap {n}", "values": {"duration": 5, "resolution": "768p"}}) for n in range(6)]
check("no dollar cap: six videos of US$ 0.50 all pass (US$ 3.00 in a day)", all(r[0] == 200 for r in sent), str([r[0] for r in sent]))
big = K.call("POST", "/api/jobs", {"modelId": "wavespeed-minimax-h3", "prompt": "nocap big", "values": {"duration": 5, "resolution": "2k"}})
check("no cap: the seventh video of the day passes", big[0] == 200, f"{big[0]} {big[2][:240]}")
for r in [*sent, big]:
    K.wait(r[1]["jobs"][0]["id"])
check("all seven were sent to WaveSpeed", len(api_calls("/api/v3/minimax/h3/text-to-video")) - k_before == 7)
s, st, _ = K.call("GET", "/api/account/ai-keys/wavespeed")
check("usage is still counted: 7 videos, US$ 3.70 estimated", st["usage"]["videos"] == 7 and abs(st["usage"]["usd"] - 3.7) < 1e-9, str(st["usage"]))
# a job that failed before anything was sent does not count in the dollars; one WaveSpeed ran and rejected still does
rows = db_rows("SELECT id FROM jobs WHERE user_id = (SELECT user_id FROM member_provider_keys ORDER BY created_at DESC LIMIT 1) AND endpoint LIKE 'wavespeed.%' ORDER BY seq")
dbw = sqlite3.connect(f"{DATA}/parallax.db", timeout=5)
dbw.execute("UPDATE jobs SET status = 'failed', error_code = 'wavespeed_no_key' WHERE id = ?", (rows[0][0],))
dbw.commit()
s, st, _ = K.call("GET", "/api/account/ai-keys/wavespeed")
check("usage: a failed job that was never sent stops counting", abs(st["usage"]["usd"] - 3.2) < 1e-9, str(st["usage"]))
dbw.execute("UPDATE jobs SET status = 'failed', error_code = 'wavespeed_moderation' WHERE id = ?", (rows[0][0],))
dbw.commit()
s, st, _ = K.call("GET", "/api/account/ai-keys/wavespeed")
check("usage: a failure after WaveSpeed accepted it still counts", abs(st["usage"]["usd"] - 3.7) < 1e-9, str(st["usage"]))
dbw.execute("UPDATE jobs SET status = 'failed', error_code = 'wavespeed_no_key' WHERE id = ?", (rows[0][0],))
dbw.commit()
dbw.close()

# ------------------------------------------------------------------ the models added on top: endpoints, fields, 4K, prices
NEW_VIDEO = ["wavespeed-gemini-omni-flash", "wavespeed-gemini-omni-reference", "wavespeed-kling-4", "wavespeed-seedance-2.6", "wavespeed-vidu-q4-reference", "wavespeed-ltx-2.5", "wavespeed-infinitetalk", "wavespeed-video-upscaler", "wavespeed-video-upscaler-pro"]
NEW_IMAGE = ["wavespeed-nano-banana-pro", "wavespeed-gpt-image-2", "wavespeed-flux-3-klein", "wavespeed-image-upscaler", "wavespeed-background-remover"]
NEW_AUDIO = ["wavespeed-minimax-speech-2.6", "wavespeed-minimax-music-2.5"]
VOICE_AUDIO = ["wavespeed-elevenlabs-v3-timing", "wavespeed-elevenlabs-v4", "wavespeed-elevenlabs-v4-turbo", "wavespeed-elevenlabs-music", "wavespeed-elevenlabs-sound-effects-v3"]
VOICE_VIDEO = ["wavespeed-sync-react-1", "wavespeed-sync-lipsync-3", "wavespeed-sync-lipsync-3-avatar", "wavespeed-kling-lipsync"]
s, out, raw = shop.call("GET", "/api/v1/models", headers=H)
by = {m["id"]: m for m in out.get("models", [])}
s, out, raw = shop.call("GET", "/api/v1/models", headers=HF)
byf = {m["id"]: m for m in out.get("models", [])}
check("new models: all listed, available with the key and named with WaveSpeed", all(i in by and by[i]["status"] == "available" and "WaveSpeed" in by[i]["name"] for i in NEW_VIDEO + NEW_IMAGE + NEW_AUDIO), str([i for i in NEW_VIDEO + NEW_IMAGE + NEW_AUDIO if i not in by]))
check("voice models: listed, available with the key, named with WaveSpeed, offline without it", all(i in by and by[i]["status"] == "available" and "WaveSpeed" in by[i]["name"] and byf[i]["status"] == "offline" for i in VOICE_AUDIO + VOICE_VIDEO), str([i for i in VOICE_AUDIO + VOICE_VIDEO if i not in by]))
check("new models: offline, with a pointer to settings, without the key", all(byf[i]["status"] == "offline" and "Configuración" in (byf[i]["statusNote"] or "") for i in NEW_VIDEO + NEW_IMAGE + NEW_AUDIO))


def controls_of(model):
    m = shop.call("GET", f"/api/v1/models/{model}", headers=H)[1]["model"]
    return m, {c["id"]: c for c in m["controls"]}


def opts(c):
    return [o["value"] for o in c.get("options", [])]


m, c = controls_of("wavespeed-gemini-omni-flash")
check("gemini omni flash: 4k offered, as a list; length as a range 3 to 15", "4k" in opts(c["resolution"]) and c["duration"]["type"] == "slider" and (c["duration"]["min"], c["duration"]["max"]) == (3, 15), str(c["resolution"]))
m, c = controls_of("wavespeed-kling-4")
check("kling 4: 720p 1080p 4k, length 3 to 30", opts(c["resolution"]) == ["720p", "1080p", "4k"] and (c["duration"]["min"], c["duration"]["max"]) == (3, 30))
m, c = controls_of("wavespeed-seedance-2.6")
check("seedance 2.6: 4k offered, sound toggle", "4k" in opts(c["resolution"]) and c["audio"]["type"] == "toggle")
m, c = controls_of("wavespeed-ltx-2.5")
check("ltx 2.5: 720p 1080p 2k 4k, length 5 to 20", opts(c["resolution"]) == ["720p", "1080p", "2k", "4k"] and (c["duration"]["min"], c["duration"]["max"]) == (5, 20))
m, c = controls_of("wavespeed-vidu-q4-reference")
check("vidu q4 reference: up to 15 photos, 4k", {x["id"]: x for x in m["slots"]}["refs"]["max"] == 15 and "4k" in opts(c["resolution"]))
m, c = controls_of("wavespeed-nano-banana-pro")
check("nano banana pro: 14 references and 4k", {x["id"]: x for x in m["slots"]}["refs"]["max"] == 14 and opts(c["resolution"]) == ["1k", "2k", "4k"])

# estimates, straight from the published tables
for model, values, want in [
    ("wavespeed-gemini-omni-flash", {"duration": 5, "resolution": "720p"}, 0.35),
    ("wavespeed-gemini-omni-flash", {"duration": 5, "resolution": "4k"}, 1.05),
    ("wavespeed-kling-4", {"duration": 5, "resolution": "4k"}, 2.4705),
    ("wavespeed-kling-4", {"duration": 10, "resolution": "1080p"}, 2.115),
    ("wavespeed-seedance-2.6", {"duration": 5, "resolution": "4k"}, 6.84),
    ("wavespeed-seedance-2.6", {"duration": 5, "resolution": "720p"}, 1.71),
    ("wavespeed-ltx-2.5", {"duration": 5, "resolution": "4k"}, 1.65),
    ("wavespeed-ltx-2.5", {"duration": 5, "resolution": "720p"}, 0.5),
    ("wavespeed-nano-banana-pro", {"resolution": "4k"}, 0.216),
    ("wavespeed-nano-banana-pro", {"resolution": "1k"}, 0.126),
    ("wavespeed-gpt-image-2", {"resolution": "2k", "quality": "high"}, 0.38),
    ("wavespeed-gpt-image-2", {}, 0.057),
    ("wavespeed-flux-3-klein", {"resolution": "2k"}, 0.04),
    ("wavespeed-image-upscaler", {"resolution": "8k"}, 0.01),
    ("wavespeed-background-remover", {}, 0.004),
    ("wavespeed-minimax-music-2.5", {}, 0.15),
]:
    s, q = quote_usd(model, values)
    check(f"estimate: {model} {values}", s == 200 and q.get("estimated_usd") == want, str(q.get("estimated_usd")))
s, q = quote_usd("wavespeed-vidu-q4-reference", {"duration": 5, "resolution": "4k"}, inputs=None)
check("estimate: vidu q4 reference 5 s at 4k", q.get("estimated_usd") == 1.6, str(q.get("estimated_usd")))
s, out, raw = shop.call("POST", "/api/v1/quote", {"modelId": "wavespeed-minimax-speech-2.6", "prompt": "a" * 1000}, headers=H)
check("estimate: speech is US$ 0.06 per 1,000 characters", out.get("estimated_usd") == 0.06, raw[:160])
s, q = quote_usd("wavespeed-infinitetalk", {"resolution": "720p"})
check("estimate: a price that depends on a file not given yet is null, never 0", s == 200 and "estimated_usd" in q and q["estimated_usd"] is None, str(q)[:200])
s, q = quote_usd("wavespeed-video-upscaler", {"resolution": "4k"})
check("estimate: upscaler without a video is null too", s == 200 and q.get("estimated_usd", 0) is None, str(q)[:200])


def upload(who, name, ctype, data):
    body_, h_ = multipart("file", name, ctype, data)
    s_, rawb, _ = who.raw("POST", "/api/v1/files", body_, {**h_, **H})
    assert s_ == 201, (s_, rawb[:200])
    return json.loads(rawb)["file"]["id"]


def run_job(model, prompt, values=None, inputs=None, path_part=None, who=None):
    who = who or E
    with lock:
        before = len(WS["calls"])
    s_, out_, raw_ = who.call("POST", "/api/jobs", {"modelId": model, "prompt": prompt, "values": values or {}, **({"inputs": inputs} if inputs else {})})
    if s_ != 200:
        return s_, out_, None, {}
    job = who.wait(out_["jobs"][0]["id"])
    with lock:
        mine = [c for c in WS["calls"][before:] if c["method"] == "POST" and "/media/uploads" not in c["path"]]
    return s_, job, mine[0]["path"] if mine else None, json.loads(mine[0]["body"]) if mine else {}


img_a = upload(E, "a.png", "image/png", PNG)
img_b = upload(E, "b.png", "image/png", PNG)
img_c = upload(E, "c.png", "image/png", PNG)
vid_a = upload(E, "v.mp4", "video/mp4", MP4)
voice = upload(E, "voice.wav", "audio/wav", WAV)
host = f"http://127.0.0.1:{FILES_PORT}/files/"

s, job, path, b = run_job("wavespeed-gemini-omni-flash", "orbit shot", {"aspect": "9:16", "duration": 6, "resolution": "4k"})
check("gemini omni flash text: right endpoint, 4k and length sent", job.get("status") == "succeeded" and path == "/api/v3/google/gemini-omni-1.2-flash/text-to-video" and b.get("resolution") == "4k" and b.get("duration") == 6 and b.get("aspect_ratio") == "9:16", f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-gemini-omni-flash", "come alive", {"duration": 4}, {"start": [img_a], "end": [img_b]})
check("gemini omni flash image: image and last_image uploaded to WaveSpeed", job.get("status") == "succeeded" and path.endswith("/gemini-omni-1.2-flash/image-to-video") and b.get("image", "").startswith(host) and b.get("last_image", "").startswith(host), f"{path} {b}")
s, job, path, b = run_job("wavespeed-kling-4", "kling shot", {"aspect": "21:9", "duration": 8, "resolution": "4k"})
check("kling 4 text: endpoint, 4k, 21:9", job.get("status") == "succeeded" and path == "/api/v3/kwaivgi/kling-v4.0/text-to-video" and b.get("resolution") == "4k" and b.get("aspect_ratio") == "21:9" and b.get("duration") == 8, f"{path} {b}")
s, job, path, b = run_job("wavespeed-kling-4", "kling from photo", {"resolution": "1080p"}, {"start": [img_a]})
check("kling 4 image: first frame only, ratio follows the picture (not sent)", job.get("status") == "succeeded" and path.endswith("/kling-v4.0/image-to-video") and b.get("image", "").startswith(host) and "aspect_ratio" not in b, f"{path} {b}")
s, job, path, b = run_job("wavespeed-seedance-2.6", "seedance", {"resolution": "4k", "duration": 6, "audio": False})
check("seedance 2.6 text: endpoint, 4k, sound off", job.get("status") == "succeeded" and path == "/api/v3/bytedance/seedance-2.6/text-to-video" and b.get("resolution") == "4k" and b.get("generate_audio") is False and b.get("duration") == 6, f"{path} {b}")
s, job, path, b = run_job("wavespeed-seedance-2.6", "seedance photo", {"aspect": "9:16"}, {"start": [img_a]})
check("seedance 2.6 image: no aspect_ratio on the image endpoint", job.get("status") == "succeeded" and path.endswith("/seedance-2.6/image-to-video") and "aspect_ratio" not in b, f"{path} {b}")
s, job, path, b = run_job("wavespeed-vidu-q4-reference", "same bottle", {"resolution": "4k"}, {"refs": [img_a, img_b, img_c]})
check("vidu q4 reference: three photos uploaded, 4k", job.get("status") == "succeeded" and path == "/api/v3/vidu/q4/reference-to-video" and len(b.get("images", [])) == 3 and all(u.startswith(host) for u in b["images"]) and b.get("resolution") == "4k", f"{path} {b}")
s, job, path, b = run_job("wavespeed-vidu-q4-reference", "no photos")
check("vidu q4 reference: refused without a photo, nothing sent", s == 400, f"{s}")
# Gemini Omni with references: several pictures and short videos, in order.
def mp4_lasting(seconds):
    """The mock clip with the length in its movie header rewritten: that header is what the server reads."""
    at = MP4.index(b"mvhd") + 4
    assert MP4[at] == 0, "expects a version 0 mvhd"
    scale = struct.unpack(">I", MP4[at + 12:at + 16])[0]
    return MP4[:at + 16] + struct.pack(">I", int(scale * seconds)) + MP4[at + 20:]


short_a, short_b = mp4_lasting(2), mp4_lasting(3)
ref_1 = upload(E, "one.mp4", "video/mp4", short_a)
ref_2 = upload(E, "two.mp4", "video/mp4", short_b)
ref_long = upload(E, "long.mp4", "video/mp4", mp4_lasting(4))
m, c = controls_of("wavespeed-gemini-omni-reference")
slots = {x["id"]: x for x in m["slots"]}
check("omni reference: 1 to 10 pictures, up to 3 videos of 3 s, 16:9 or 9:16, length 3 to 15 (8)", (slots["refs"]["min"], slots["refs"]["max"], slots["refs"]["accept"]) == (1, 10, ["image"]) and (slots["videos"]["min"], slots["videos"]["max"], slots["videos"]["maxSeconds"], slots["videos"]["accept"]) == (0, 3, 3, ["video"]) and opts(c["aspect"]) == ["16:9", "9:16"] and opts(c["resolution"]) == ["360p", "720p", "1080p", "4k"] and (c["duration"]["min"], c["duration"]["max"], c["duration"]["default"]) == (3, 15, 8), str(m["slots"]))
for values, want in [({"resolution": "360p", "duration": 5}, 0.115), ({}, 0.56), ({"resolution": "1080p", "duration": 10}, 1.05), ({"resolution": "4k", "duration": 15}, 3.15)]:
    s, q = quote_usd("wavespeed-gemini-omni-reference", values, inputs={"refs": [img_a], "videos": [ref_1]})
    check(f"estimate: omni reference {values} is US$ {want}", s == 200 and q.get("estimated_usd") == want, str(q.get("estimated_usd")))
with lock:
    puts0 = len(FILES["puts"])
s, job, path, b = run_job("wavespeed-gemini-omni-reference", "<IMAGE_REF_0> works as in <VIDEO_REF_0>", {"aspect": "9:16", "duration": 6, "resolution": "1080p"}, {"refs": [img_b, img_a], "videos": [ref_2, ref_1]})
with lock:
    put = {p["data"]: i for i, p in enumerate(FILES["puts"][puts0:])}
    urls = list(b.get("reference_videos", []))
check("omni reference: endpoint and body", job.get("status") == "succeeded" and path == "/api/v3/google/gemini-omni-1.2-flash/reference-to-video" and set(b) == {"prompt", "images", "reference_videos", "aspect_ratio", "resolution", "duration"} and b["prompt"] == "<IMAGE_REF_0> works as in <VIDEO_REF_0>" and (b["aspect_ratio"], b["resolution"], b["duration"]) == ("9:16", "1080p", 6), f"{path} {b} {job.get('error')}")
ids_in_order = db_rows("SELECT inputs, request FROM jobs WHERE id = ?", job.get("id"))
stored = json.loads(ids_in_order[0][1])["body"] if ids_in_order else {}
check("omni reference: pictures and videos keep the order given", stored.get("images") == [f"asset:{img_b}", f"asset:{img_a}"] and stored.get("reference_videos") == [f"asset:{ref_2}", f"asset:{ref_1}"], str(stored))
check("omni reference: both videos uploaded byte for byte, addresses from WaveSpeed", short_a in put and short_b in put and len(urls) == 2 and all(u.startswith(host) for u in urls + b.get("images", [])), str(urls))
s, job, path, b = run_job("wavespeed-gemini-omni-reference", "only pictures", {}, {"refs": [img_a]})
check("omni reference: without videos the field is not sent", job.get("status") == "succeeded" and "reference_videos" not in b and len(b.get("images", [])) == 1 and b.get("duration") == 8 and b.get("resolution") == "720p", f"{path} {b}")
for label, inputs, say in [
    ("0 pictures", {}, "fotos del producto"),
    ("0 pictures, one video", {"videos": [ref_1]}, "fotos del producto"),
    ("11 pictures", {"refs": [img_a] * 11}, "como máximo 10"),
    ("4 videos", {"refs": [img_a], "videos": [ref_1] * 4}, "como máximo 3"),
    ("a video of 4 s", {"refs": [img_a], "videos": [ref_1, ref_long]}, "como máximo 3 segundos"),
    ("a picture as a video", {"refs": [img_a], "videos": [img_b]}, "no una imagen"),
]:
    with lock:
        before = len(WS["calls"])
    s, out, raw = E.call("POST", "/api/jobs", {"modelId": "wavespeed-gemini-omni-reference", "prompt": "p", "inputs": inputs})
    with lock:
        sent = len(WS["calls"]) - before
    check(f"omni reference: {label} refused in Spanish, nothing sent", s == 400 and say in out["error"]["message"].lower() and sent == 0, f"{s} {raw[:200]}")

s, job, path, b = run_job("wavespeed-ltx-2.5", "ltx", {"resolution": "4k", "duration": 10})
check("ltx 2.5 text: endpoint, 4k, 10 s", job.get("status") == "succeeded" and path == "/api/v3/lightricks/ltx-2.5/text-to-video" and b.get("resolution") == "4k" and b.get("duration") == 10, f"{path} {b}")
s, job, path, b = run_job("wavespeed-ltx-2.5", "ltx photo", {}, {"start": [img_a]})
check("ltx 2.5 image: image endpoint", job.get("status") == "succeeded" and path.endswith("/ltx-2.5/image-to-video") and b.get("image", "").startswith(host), f"{path} {b}")
s, q = quote_usd("wavespeed-infinitetalk", {"resolution": "720p"}, inputs={"portrait": [img_a], "voice": [voice]})
check("estimate: infinitetalk follows the length of the recording (3 s at 720p is US$ 0.18)", q.get("estimated_usd") == 0.18, str(q.get("estimated_usd")))
s, job, path, b = run_job("wavespeed-infinitetalk", "", {"resolution": "720p"}, {"portrait": [img_a], "voice": [voice]})
check("infinitetalk: image and audio uploaded, 720p, no empty prompt sent", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/infinitetalk" and b.get("image", "").startswith(host) and b.get("audio", "").startswith(host) and "prompt" not in b and b.get("resolution") == "720p", f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-infinitetalk", "", {}, {"portrait": [img_a]})
check("infinitetalk: refused without the recording", s == 400, f"{s}")
rows = db_rows("SELECT duration FROM assets WHERE id = ?", vid_a)
secs = rows[0][0] if rows else None
s, q = quote_usd("wavespeed-video-upscaler", {"resolution": "4k"}, inputs={"video": [vid_a]})
want = round(max(3, -(-secs // 1)) * 0.02, 6) if secs else None
check("estimate: video upscaler 4k is US$ 0.02 a second of the video (3 s at least)", secs and q.get("estimated_usd") == want, f"{secs} {q.get('estimated_usd')} {want}")
s, q2 = quote_usd("wavespeed-video-upscaler-pro", {"resolution": "4k"}, inputs={"video": [vid_a]})
check("estimate: the Pro upscaler is dearer: US$ 0.08 a second", secs and q2.get("estimated_usd") == round(max(3, -(-secs // 1)) * 0.08, 6), str(q2.get("estimated_usd")))
with lock:
    puts0 = len(FILES["puts"])
s, job, path, b = run_job("wavespeed-video-upscaler", "", {"resolution": "4k"}, {"video": [vid_a]})
with lock:
    sent_video = [p for p in FILES["puts"][puts0:] if p["size"] == len(MP4)]
check("video upscaler: the library video went to WaveSpeed's upload, byte for byte, then the job asked for 4k", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/video-upscaler" and b.get("target_resolution") == "4k" and b.get("video", "").startswith(host) and sent_video and sent_video[0]["data"] == MP4 and sent_video[0]["auth"] is None, f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-video-upscaler-pro", "", {"resolution": "2k"}, {"video": [vid_a]})
check("video upscaler pro: its own endpoint", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/video-upscaler-pro" and b.get("target_resolution") == "2k", f"{path} {b}")
s, job, path, b = run_job("wavespeed-video-upscaler", "", {}, {"video": [img_a]})
check("video upscaler: a picture is not a video", s == 400, f"{s}")
s, job, path, b = run_job("wavespeed-image-upscaler", "", {"resolution": "4k"}, {"image": [img_a]})
check("image upscaler: image uploaded, 4k, png", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/image-upscaler" and b.get("target_resolution") == "4k" and b.get("output_format") == "png" and b.get("image", "").startswith(host), f"{path} {b}")
s, job, path, b = run_job("wavespeed-background-remover", "", {}, {"image": [img_a]})
check("background remover: image only", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/image-background-remover" and set(b) == {"image"}, f"{path} {b}")
s, job, path, b = run_job("wavespeed-nano-banana-pro", "pro text", {"resolution": "4k", "aspect": "16:9"})
check("nano banana pro text: 4k, ratio", job.get("status") == "succeeded" and path == "/api/v3/google/nano-banana-pro/text-to-image" and b.get("resolution") == "4k" and b.get("aspect_ratio") == "16:9", f"{path} {b}")
s, job, path, b = run_job("wavespeed-nano-banana-pro", "pro edit", {"resolution": "2k"}, {"refs": [img_a, img_b]})
check("nano banana pro with photos: edit endpoint, both photos, ratio follows the first", job.get("status") == "succeeded" and path == "/api/v3/google/nano-banana-pro/edit" and len(b.get("images", [])) == 2 and "aspect_ratio" not in b, f"{path} {b}")
s, job, path, b = run_job("wavespeed-gpt-image-2", "gpt text", {"resolution": "2k", "quality": "high", "aspect": "3:4"})
check("gpt image 2 text: quality and 2k", job.get("status") == "succeeded" and path == "/api/v3/openai/gpt-image-2/text-to-image" and b.get("quality") == "high" and b.get("resolution") == "2k" and b.get("aspect_ratio") == "3:4", f"{path} {b}")
s, q = quote_usd("wavespeed-gpt-image-2", {"resolution": "2k", "quality": "high"}, inputs={"refs": [img_a, img_b]})
check("estimate: gpt image 2 edit with two photos adds US$ 0.0114", abs(q.get("estimated_usd", 0) - 0.4009) < 1e-9, str(q.get("estimated_usd")))
s, job, path, b = run_job("wavespeed-gpt-image-2", "gpt edit", {}, {"refs": [img_a]})
check("gpt image 2 with a photo: edit endpoint", job.get("status") == "succeeded" and path == "/api/v3/openai/gpt-image-2/edit" and len(b.get("images", [])) == 1, f"{path} {b}")
s, job, path, b = run_job("wavespeed-flux-3-klein", "klein", {"resolution": "2k"}, {"refs": [img_a, img_b, img_c]})
check("flux 3 klein with three photos: edit endpoint, 2k", job.get("status") == "succeeded" and path == "/api/v3/wavespeed-ai/flux-3-klein-image-distilled/edit" and len(b.get("images", [])) == 3 and b.get("resolution") == "2k", f"{path} {b}")
s, q = quote_usd("wavespeed-flux-3-klein", {"resolution": "2k"}, inputs={"refs": [img_a, img_b, img_c]})
check("estimate: flux 3 klein 2k with three photos is US$ 0.084", q.get("estimated_usd") == 0.084, str(q.get("estimated_usd")))
s, job, path, b = run_job("wavespeed-minimax-speech-2.6", "Hola, esto es una prueba de voz en español.", {"voice": "Calm_Woman"})
check("speech: Spanish, voice, mp3, text as given", job.get("status") == "succeeded" and path == "/api/v3/minimax/speech-2.6-turbo" and b.get("language_boost") == "Spanish" and b.get("voice_id") == "Calm_Woman" and b.get("text", "").startswith("Hola") and b.get("format") == "mp3", f"{path} {b} {job.get('error')}")
check("speech: the result is saved as audio", job.get("assets") and job["assets"][0]["kind"] == "audio", str(job.get("assets"))[:200])
s, job, path, b = run_job("wavespeed-minimax-music-2.5", "una letra de prueba para la canción\nsegundo verso de la canción", {"style": "folk acústico"})
check("music: lyrics and style sent, saved as audio", job.get("status") == "succeeded" and path == "/api/v3/minimax/music-2.5" and b.get("lyrics", "").startswith("una letra") and b.get("prompt") == "folk acústico" and job["assets"][0]["kind"] == "audio", f"{path} {b} {job.get('error')}")

# ------------------------------------------------------------------ ElevenLabs voices, lip-sync and sound
m, c = controls_of("wavespeed-elevenlabs-v3-timing")
check("v3 timing: voice menu with the preset names, a box for any ElevenLabs id, stability 0 to 1 at 0.5, no similarity", opts(c["voice"])[:3] == ["Alicia", "Aria", "Callum"] and c["voice_id"]["type"] == "text" and (c["stability"]["min"], c["stability"]["max"], c["stability"]["default"]) == (0, 1, 0.5) and "similarity" not in c and "voz con tiempos" in m["name"] and m["prompt"]["maxLength"] == 5000, str(m["name"]))
m, c = controls_of("wavespeed-elevenlabs-v4-turbo")
check("v4 turbo: similarity 0 to 1 at 0.75, script up to 10,000 characters", c["similarity"]["default"] == 0.75 and m["prompt"]["maxLength"] == 10000)
m, c = controls_of("wavespeed-sync-react-1")
slots = {x["id"]: x for x in m["slots"]}
check("react-1: video and voice slots, six emotions, lips/face/head", slots["video"]["accept"] == ["video"] and slots["voice"]["accept"] == ["audio"] and opts(c["emotion"]) == ["neutral", "happy", "sad", "angry", "disgusted", "surprised"] and opts(c["model_mode"]) == ["lips", "face", "head"] and c["model_mode"]["default"] == "face")
m, c = controls_of("wavespeed-sync-lipsync-3-avatar")
check("lipsync-3 avatar: a still portrait and a voice", {x["id"]: x["accept"] for x in m["slots"]} == {"portrait": ["image"], "voice": ["audio"]})
m, c = controls_of("wavespeed-elevenlabs-music")
check("elevenlabs music: duration 5 to 300 s and an instrumental toggle on", (c["duration"]["min"], c["duration"]["max"]) == (5, 300) and c["instrumental"]["default"] is True)
m, c = controls_of("wavespeed-elevenlabs-sound-effects-v3")
check("sound effects v3: duration 0.5 to 30 s, loop off", (c["duration"]["min"], c["duration"]["max"]) == (0.5, 30) and c["loop"]["default"] is False)

for model, values, prompt, want in [
    ("wavespeed-elevenlabs-v3-timing", {}, "a" * 1000, 0.2),
    ("wavespeed-elevenlabs-v4", {}, "a" * 1000, 0.08),
    ("wavespeed-elevenlabs-v4-turbo", {}, "a" * 1000, 0.04),
    ("wavespeed-elevenlabs-music", {"duration": 30}, "p", 3.0),
    ("wavespeed-elevenlabs-sound-effects-v3", {"duration": 10}, "p", 0.02),
    ("wavespeed-elevenlabs-sound-effects-v3", {"duration": 1.5}, "p", 0.004),
]:
    s, out, raw = shop.call("POST", "/api/v1/quote", {"modelId": model, "prompt": prompt, "values": values}, headers=H)
    check(f"estimate: {model} {values or ''}", out.get("estimated_usd") == want, str(out.get("estimated_usd")))
s, q = quote_usd("wavespeed-sync-lipsync-3", {}, inputs={"video": [vid_a], "voice": [voice]})
check("estimate: lipsync-3 is US$ 0.135 a second of the AUDIO (3 s), not of the video", q.get("estimated_usd") == 0.405, str(q.get("estimated_usd")))
s, q = quote_usd("wavespeed-sync-react-1", {}, inputs={"video": [vid_a], "voice": [voice]})
check("estimate: react-1 is US$ 0.167 a second of audio (3 s)", q.get("estimated_usd") == 0.501, str(q.get("estimated_usd")))
s, q = quote_usd("wavespeed-kling-lipsync", {}, inputs={"video": [vid_a], "voice": [voice]})
check("estimate: kling lipsync is US$ 0.03 a second of audio, 3 s at least", q.get("estimated_usd") == 0.09, str(q.get("estimated_usd")))
s, q = quote_usd("wavespeed-sync-lipsync-3-avatar", {}, inputs={"portrait": [img_a], "voice": [voice]})
check("estimate: lipsync-3 avatar is US$ 0.135 a second of audio", q.get("estimated_usd") == 0.405, str(q.get("estimated_usd")))
s, q = quote_usd("wavespeed-sync-lipsync-3", {}, inputs={"video": [vid_a]})
check("estimate: lipsync-3 without the audio is null, never 0", s == 200 and "estimated_usd" in q and q["estimated_usd"] is None, str(q)[:200])

s, job, path, b = run_job("wavespeed-elevenlabs-v3-timing", "Hola [pause] mundo", {"voice": "Aria", "stability": 0.3})
check("v3 timing: endpoint, text with its pause tag, preset voice, stability", job.get("status") == "succeeded" and path == "/api/v3/elevenlabs/eleven-v3/timing" and b == {"text": "Hola [pause] mundo", "voice_id": "Aria", "stability": 0.3} and job["assets"][0]["kind"] == "audio", f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-elevenlabs-v3-timing", "Hola mundo", {"voice": "Aria", "voice_id": "  21m00Tcm4TlvDq8ikWAM "})
check("v3 timing: a voice id typed by the member replaces the menu", b.get("voice_id") == "21m00Tcm4TlvDq8ikWAM", str(b))
meta = job.get("meta", {})
check("v3 timing: the character timestamps reach the job as sent, and as words", meta.get("timestamps", {}).get("alignment", {}).get("characters") == list("Hola mundo") and [w["word"] for w in meta.get("words", [])] == ["Hola", "mundo"] and meta["words"][1]["start"] == 0.5 and abs(meta["words"][1]["end"] - 1.0) < 1e-9, str(meta)[:300])
s, gen, raw = shop.call("POST", "/api/v1/generations", {"modelId": "wavespeed-elevenlabs-v3-timing", "prompt": "Hola mundo", "values": {}}, headers=H)
gid = (gen.get("generations") or [{}])[0].get("id")
final = {}
end = time.time() + 60
while gid and time.time() < end:
    final = shop.call("GET", f"/api/v1/generations/{gid}", headers=H)[1].get("generation", {})
    if final.get("status") in ("succeeded", "failed"):
        break
    time.sleep(0.5)
tm = final.get("timings") or {}
check("v3 timing: the public API returns timings {timestamps, words} next to the audio file", final.get("status") == "succeeded" and [w["word"] for w in tm.get("words", [])] == ["Hola", "mundo"] and tm.get("timestamps") and final["files"][0]["kind"] == "audio" and "apiKeyId" not in json.dumps(final), str(final)[:300])
s, job, path, b = run_job("wavespeed-elevenlabs-v4", "[whispering] hola", {"voice": "Callum", "stability": 0.4, "similarity": 0.9})
check("v4: text, voice, stability and similarity; no timings on a voice that has none", job.get("status") == "succeeded" and path == "/api/v3/elevenlabs/eleven-v4" and b == {"text": "[whispering] hola", "voice_id": "Callum", "stability": 0.4, "similarity": 0.9} and "words" not in job.get("meta", {}), f"{path} {b}")
s, job, path, b = run_job("wavespeed-elevenlabs-v4-turbo", "hola", {})
check("v4 turbo: its own endpoint and default voice", path == "/api/v3/elevenlabs/eleven-v4-turbo" and b.get("voice_id") == "Alicia" and b.get("similarity") == 0.75, f"{path} {b}")
s, job, path, b = run_job("wavespeed-sync-react-1", "", {"emotion": "happy", "model_mode": "head"}, {"video": [vid_a], "voice": [voice]})
check("react-1: video and audio uploaded, emotion and mode sent, result is a video", job.get("status") == "succeeded" and path == "/api/v3/sync/react-1" and b.get("video", "").startswith(host) and b.get("audio", "").startswith(host) and b.get("emotion") == "happy" and b.get("model_mode") == "head" and job["assets"][0]["kind"] == "video", f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-sync-lipsync-3", "", {}, {"video": [vid_a], "voice": [voice]})
check("lipsync-3: only video and audio are sent", job.get("status") == "succeeded" and path == "/api/v3/sync/lipsync-3" and set(b) == {"video", "audio"}, f"{path} {b}")
s, job, path, b = run_job("wavespeed-sync-lipsync-3-avatar", "", {}, {"portrait": [img_a], "voice": [voice]})
check("lipsync-3 avatar: image and audio sent", job.get("status") == "succeeded" and path == "/api/v3/sync/lipsync-3/avatar" and set(b) == {"image", "audio"}, f"{path} {b}")
s, job, path, b = run_job("wavespeed-kling-lipsync", "", {}, {"video": [vid_a], "voice": [voice]})
check("kling lipsync: video and audio sent", job.get("status") == "succeeded" and path == "/api/v3/kwaivgi/kling-lipsync/audio-to-video" and set(b) == {"video", "audio"}, f"{path} {b}")
s, job, path, b = run_job("wavespeed-sync-react-1", "", {}, {"video": [vid_a]})
check("react-1: refused without the audio", s == 400, f"{s}")
s, job, path, b = run_job("wavespeed-elevenlabs-music", "ambient pads", {"duration": 20})
check("elevenlabs music: milliseconds, instrumental on, saved as audio", job.get("status") == "succeeded" and path == "/api/v3/elevenlabs/music" and b == {"prompt": "ambient pads", "music_length_ms": 20000, "force_instrumental": True} and job["assets"][0]["kind"] == "audio", f"{path} {b} {job.get('error')}")
s, job, path, b = run_job("wavespeed-elevenlabs-sound-effects-v3", "a deep cinematic impact", {"duration": 2.5})
check("sound effects v3: duration, loop and influence sent", job.get("status") == "succeeded" and path == "/api/v3/elevenlabs/sound-effects-v3" and b == {"prompt": "a deep cinematic impact", "duration": 2.5, "loop": False, "prompt_influence": 0.3}, f"{path} {b}")

# an upscale whose price cannot be worked out is refused before anything is sent
dbw = sqlite3.connect(f"{DATA}/parallax.db", timeout=5)
dbw.execute("UPDATE assets SET duration = NULL WHERE id = ?", (vid_a,))
dbw.commit()
dbw.close()
with lock:
    before_unknown = len(api_calls("/api/v3/wavespeed-ai/video-upscaler"))
s, out, raw = E.call("POST", "/api/jobs", {"modelId": "wavespeed-video-upscaler", "values": {"resolution": "4k"}, "inputs": {"video": [vid_a]}})
check("unknown price: refused with price_unknown, never counted as zero, nothing sent", s == 409 and out["error"]["code"] == "price_unknown" and len(api_calls("/api/v3/wavespeed-ai/video-upscaler")) == before_unknown, raw[:200])

# models that run on the key come first, and the others say they do not use it
s, cat, _ = E.call("GET", "/api/cinema/catalog")
check("cinema: a member with the key starts on models that run on it", cat["defaults"]["stillModelId"] == "wavespeed-nano-banana-pro" and cat["defaults"]["videoModelId"] == "wavespeed-ltx-2.5", str(cat.get("defaults")))
s, cat, _ = F.call("GET", "/api/cinema/catalog")
check("cinema: a member without the key keeps the usual defaults", cat["defaults"]["stillModelId"] == "nano-banana-2", str(cat.get("defaults")))
s, pr, _ = E.call("POST", "/api/cinema/projects", {"title": "Own key film"})
proj = pr.get("project", {})
check("cinema: a new project starts on the key's models", s in (200, 201) and proj.get("stillModelId") == "wavespeed-nano-banana-pro" and proj.get("videoModelId") == "wavespeed-ltx-2.5", str(proj)[:200])
with lock:
    gw_before = len(GATEWAY["calls"])
    ws_before = len(api_calls("/api/v3/google/nano-banana-pro/edit"))
s, app_q, _ = E.call("POST", "/api/apps/restyle/price", {"fields": {}, "inputs": {"photo": [img_a]}})
s, app_q_gw, _ = F.call("POST", "/api/apps/restyle/price", {"fields": {}, "inputs": {"photo": [img_a]}})
app_price = app_q.get("price", {})
app_price_gw = app_q_gw.get("price", {})
s, run, raw = E.call("POST", "/api/apps/restyle/run", {"fields": {}, "inputs": {"photo": [img_a]}})
if s == 200:
    for j in run.get("run", {}).get("jobs", []):
        E.wait(j["id"])
with lock:
    app_calls = len(api_calls("/api/v3/google/nano-banana-pro/edit")) - ws_before
    gw_app = len(GATEWAY["calls"]) - gw_before
check("apps: an app that ran on a gateway model runs on the WaveSpeed twin for a member with the key", s == 200 and app_calls == 1 and gw_app == 0, f"{s} ws={app_calls} gateway={gw_app} {raw[:160]}")

app_jobs = (run.get("run", {}).get("jobs", []) if s == 200 else [])
dbq = sqlite3.connect(f"{DATA}/parallax.db", timeout=5)
app_est = [dbq.execute("SELECT est_usd FROM jobs WHERE id = ?", (j["id"],)).fetchone()[0] for j in app_jobs]
dbq.close()
check("apps: the quoted price is the WaveSpeed twin's, the same as the job's cost, and cheaper than the gateway model's",
      len(app_jobs) == 1 and app_price.get("millicredits") == app_jobs[0]["cost"] and app_price_gw.get("millicredits", 0) > app_price.get("millicredits", 0),
      f"quote={app_price} gateway={app_price_gw} job={[j.get('cost') for j in app_jobs]}")
check("apps: the quote carries the US$ estimate of the twin, equal to what the job reserved; the gateway quote has none",
      len(app_est) == 1 and app_est[0] > 0 and app_price.get("estimatedUsd") == app_est[0] and "estimatedUsd" not in app_price_gw,
      f"quote={app_price} reserved={app_est} gateway={app_price_gw}")

# ads: a campaign format on a gateway model runs on the WaveSpeed twin, never the gateway
s, out, _ = E.call("POST", "/api/ads/products", {"name": "Key lamp", "imageIds": [img_a]})
ad_product = out.get("product", {})
s, out, _ = E.call("POST", "/api/ads/campaigns", {"name": "Key run", "productId": ad_product.get("id"), "formats": ["hero-shot"]})
ad_cid = out.get("campaign", {}).get("id")
s, out, _ = E.call("GET", f"/api/ads/campaigns/{ad_cid}/quote")
ad_quote = out.get("quote", {})
with lock:
    gw_before = len(GATEWAY["calls"])
    ws_before = len(api_calls("/api/v3/openai/gpt-image-2/edit"))
s, out, raw = E.call("POST", f"/api/ads/campaigns/{ad_cid}/run", {"expectedCost": ad_quote.get("total")})
if s == 200:
    deadline = time.time() + 60
    while time.time() < deadline:
        _, c_out, _ = E.call("GET", f"/api/ads/campaigns/{ad_cid}")
        if c_out.get("campaign", {}).get("status") == "done":
            break
        time.sleep(0.5)
    ad_items = [i for g in c_out.get("campaign", {}).get("groups", []) for i in g["items"]]
else:
    ad_items = []
with lock:
    ad_ws = len(api_calls("/api/v3/openai/gpt-image-2/edit")) - ws_before
    ad_gw = len(GATEWAY["calls"]) - gw_before
check("ads: a campaign format on a gateway model runs on the WaveSpeed twin for a member with the key",
      s == 200 and len(ad_items) == 1 and ad_items[0]["status"] == "succeeded"
      and (ad_items[0].get("job") or {}).get("modelId") == "wavespeed-gpt-image-2" and ad_ws == 1 and ad_gw == 0,
      f"{s} {[(i['status'], (i.get('job') or {}).get('modelId'), i.get('cost')) for i in ad_items]} ws={ad_ws} gateway={ad_gw} {raw[:120]}")

ad_job_ids = [(i.get("job") or {}).get("id") for i in ad_items]
dbq = sqlite3.connect(f"{DATA}/parallax.db", timeout=5)
ad_est = [dbq.execute("SELECT est_usd FROM jobs WHERE id = ?", (jid,)).fetchone()[0] for jid in ad_job_ids if jid]
dbq.close()
check("ads: the quote, the stored cost of the ad and the job's cost are all the twin's price",
      len(ad_items) == 1 and ad_quote.get("total") == ad_items[0].get("cost") == (ad_items[0].get("job") or {}).get("cost"),
      f"quote={ad_quote.get('total')} item={[i.get('cost') for i in ad_items]} job={[(i.get('job') or {}).get('cost') for i in ad_items]}")
check("ads: the quote carries the US$ estimate of the twin, equal to what the job reserved",
      len(ad_est) == 1 and ad_est[0] > 0 and ad_quote.get("estimatedUsd") == ad_est[0], f"quote={ad_quote} reserved={ad_est}")

# ------------------------------------------------------------------ errors name the provider and say why; no switching
gw0 = len(GATEWAY["calls"])
with lock:
    google0 = len(GOOGLE["calls"])
nb = E.wait(E.generate("wavespeed-wan-3.0", "no money [nobalance]"))
check("no balance: names WaveSpeed and the balance", nb.get("status") == "failed" and re.search(r"WaveSpeed", nb["error"]["message"]) and re.search(r"saldo", nb["error"]["message"]), str(nb.get("error")))
md = E.wait(E.generate("wavespeed-wan-3.0", "bad content [mod]"))
check("rejected content: names WaveSpeed and moderation", md.get("status") == "failed" and re.search(r"WaveSpeed", md["error"]["message"]) and re.search(r"moderaci", md["error"]["message"]), str(md.get("error")))
nm = E.wait(E.generate("wavespeed-wan-3.0", "gone [nomodel]"))
check("model unavailable: names WaveSpeed", nm.get("status") == "failed" and re.search(r"WaveSpeed", nm["error"]["message"]) and re.search(r"no est[aá] disponible", nm["error"]["message"]), str(nm.get("error")))
with lock:
    WS["rate_left"] = 2
rl = E.wait(E.generate("wavespeed-wan-3.0", "busy [rate]"), 180)
check("rate limit (429): waits and retries politely, then succeeds", rl.get("status") == "succeeded", f"{rl.get('status')} {rl.get('error')}")
H_BAD = member()
H_BAD.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_BAD})
bad = H_BAD.wait(H_BAD.generate("wavespeed-seedream-5.5", "wrong key"))
check("invalid key: names WaveSpeed and the key", bad.get("status") == "failed" and re.search(r"WaveSpeed", bad["error"]["message"]) and re.search(r"clave", bad["error"]["message"]), str(bad.get("error")))
with lock:
    google1 = len(GOOGLE["calls"])
check("failures never switch provider (gateway and Google untouched)", len(GATEWAY["calls"]) == gw0 and google1 == google0, f"gw={len(GATEWAY['calls']) - gw0} google={google1 - google0}")

# ------------------------------------------------------------------ restart during polling never starts a second prediction
with lock:
    WS["hold"] = True
r_job = E.generate("wavespeed-wan-3.0", "restart shot")
deadline = time.time() + 60
call_id = None
while time.time() < deadline:
    rows = db_rows("SELECT treg_call_id FROM jobs WHERE id = ?", r_job)
    if rows and rows[0][0]:
        call_id = rows[0][0]
        break
    time.sleep(0.3)
started = len(api_calls("/api/v3/alibaba/wan-3.0/text-to-video"))
check("restart: prediction id saved on the job before polling", bool(call_id) and call_id.startswith("wsp:") and WS_KEY not in call_id, str(call_id))
stop(app, signal.SIGKILL)
check("restart: server is down", wait_port(up=False))
with lock:
    WS["hold"] = False
app = boot(log)
check("restart: server up again", wait_port())
r_done = E.wait(r_job, 120)
check("restart: finished after the restart", r_done.get("status") == "succeeded", f"{r_done.get('status')} {r_done.get('error')}")
check("restart: no second prediction was started", len(api_calls("/api/v3/alibaba/wan-3.0/text-to-video")) == started, f"{len(api_calls('/api/v3/alibaba/wan-3.0/text-to-video'))} vs {started}")

# ------------------------------------------------------------------ where the key may and may not go
with lock:
    host_calls = list(FILES["calls"]) + [{"auth": p["auth"]} for p in FILES["puts"]]
check("the file host (uploads and results) never saw the key", host_calls and all(c["auth"] is None for c in host_calls) and WS_KEY not in json.dumps([c for c in FILES["calls"]]), str(len(host_calls)))
everything = json.dumps(GOOGLE["calls"]) + json.dumps(GATEWAY["calls"])
check("the WaveSpeed key never went to Google or the gateway", WS_KEY not in everything and "ws_live" not in everything)
check("the API host only ever got the key as a Bearer header", all(c["auth"] == f"Bearer {WS_KEY}" or c["auth"] == f"Bearer {WS_BAD}" for c in WS["calls"]) and all(WS_KEY not in c["path"] and WS_KEY not in c["body"] for c in WS["calls"]))

# a Google key present at the same time is not used for WaveSpeed models, and vice versa
E.call("PUT", "/api/account/ai-keys/google", {"key": GOOGLE_KEY})
g = E.wait(E.generate("wavespeed-seedream-5.5", "with both keys"))
check("with both keys saved, a WaveSpeed model still goes to WaveSpeed only", g.get("status") == "succeeded" and not any(GOOGLE_KEY in json.dumps(c) for c in WS["calls"]) and len(GOOGLE["calls"]) == google1)

rows = json.dumps(db_rows("SELECT * FROM jobs"))
check("job rows carry no key", WS_KEY not in rows and GOOGLE_KEY not in rows)
log.flush()
text = open(log_path, errors="replace").read()
check("server log carries no key", WS_KEY not in text and GOOGLE_KEY not in text and WS_BAD not in text)
_, _, raw = E.call("GET", "/api/jobs?limit=50")
check("job list carries no key", WS_KEY not in raw)
for path in ("/api/account", "/api/account/ai-keys"):
    check(f"{path} carries no key", WS_KEY not in E.call("GET", path)[2])

# ------------------------------------------------------------------ account deletion
D = member()
D.call("PUT", "/api/account/ai-keys/wavespeed", {"key": WS_KEY})
D.call("PUT", "/api/account/ai-keys/google", {"key": GOOGLE_KEY})
uid = D.call("GET", "/api/auth/me")[1].get("user", {}).get("id")
before = db_rows("SELECT COUNT(*) FROM member_provider_keys WHERE user_id = ?", uid)[0][0]
s, out, raw = D.call("DELETE", "/api/account", {"confirm": "DELETE", "password": "correct horse battery"})
after = db_rows("SELECT COUNT(*) FROM member_provider_keys WHERE user_id = ?", uid)[0][0]
check("deleting the account deletes every provider key", before == 2 and s == 200 and after == 0, f"{before} {s} {after}")

stop(app)
print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
