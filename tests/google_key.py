"""Google key, per member: storage, test button, routing of image and video jobs.

Runner: own-server. `python3 tests/run.py tests/google_key.py` calls this file as
`google_key.py <app-root> <data-dir> <port>` and starts no server of its own.
A folder named `logs` must exist next to <data-dir>.

The app runs in live mode against two local fakes: a gateway (stands in for Treg) and a
Google API. No real service and no real key is ever involved.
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
import zlib

APP, DATA, PORT = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = f"http://127.0.0.1:{PORT}"
LOGS = os.path.join(os.path.dirname(DATA), "logs")
results = []

KEY_A = "AIzaSyTESTKEYAAAAAAAAAAAAAAAAAAAAAAA1a2b"  # Google style
KEY_B = "gk-other-prefix-TESTKEY-BBBBBBBBBBBB-9z8y"  # another prefix: format must not demand AIza
KEY_BAD = "AIzaSyBADBADBADBADBADBADBADBADBADBADBAD"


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


PNG_B64 = base64.b64encode(png()).decode()
with open(os.path.join(APP, "mock-media", "video-16x9-a.mp4"), "rb") as f:
    MP4 = f.read()

# ------------------------------------------------------------------ fakes

lock = threading.Lock()
G = {"calls": [], "interactions": 0, "file_polls": {}, "hold_files": False}
GW = {"calls": []}
OTHER = {"calls": []}


def image_reply(handler):
    handler.reply(200, {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": PNG_B64}}]}, "finishReason": "STOP"}]})


class Base(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def body(self):
        n = int(self.headers.get("content-length") or 0)
        return self.rfile.read(n) if n else b""

    def reply(self, status, obj=None, raw=None, ctype="application/json", extra=None):
        data = raw if raw is not None else json.dumps(obj if obj is not None else {}).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)


class Google(Base):
    def record(self, body):
        with lock:
            G["calls"].append({"method": self.command, "path": self.path, "key": self.headers.get("x-goog-api-key"), "body": body.decode("utf8", "replace")})

    def do_GET(self):
        self.record(b"")
        key = self.headers.get("x-goog-api-key")
        if key == KEY_BAD:
            return self.reply(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT", "message": "API key not valid. Please pass a valid API key.", "details": [{"reason": "API_KEY_INVALID"}]}})
        if self.path.startswith("/v1beta/models"):
            return self.reply(200, {"models": [{"name": "models/gemini-3.1-flash-image"}, {"name": "models/gemini-omni-1.2-flash"}, {"name": "models/gemini-3-pro-image"}]})
        m = re.match(r"^/v1beta/files/(v\d+):download", self.path)
        if m:
            return self.reply(302, raw=b"", extra={"Location": f"http://127.0.0.1:{OTHER_PORT}/blob/{m.group(1)}"})
        m = re.match(r"^/v1beta/files/(v\d+)$", self.path)
        if m:
            with lock:
                n = G["file_polls"][m.group(1)] = G["file_polls"].get(m.group(1), 0) + 1
                held = G["hold_files"]
            state = "PROCESSING" if (held or n < 2) else "ACTIVE"
            return self.reply(200, {"name": f"files/{m.group(1)}", "state": state, "mimeType": "video/mp4"})
        self.reply(404, {"error": {"code": 404, "status": "NOT_FOUND", "message": "nope"}})

    def do_POST(self):
        body = self.body()
        self.record(body)
        key = self.headers.get("x-goog-api-key")
        text = body.decode("utf8", "replace")
        if key == KEY_BAD:
            return self.reply(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT", "message": "API key not valid.", "details": [{"reason": "API_KEY_INVALID"}]}})
        if "[leak]" in text:
            return self.reply(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT", "message": f"Request rejected for key {key} and again ?key={key}"}})
        if "[err500]" in text:
            return self.reply(500, {"error": {"code": 500, "status": "INTERNAL", "message": "boom"}})
        if "[busy503]" in text:
            return self.reply(503, {"error": {"code": 503, "status": "UNAVAILABLE", "message": "overloaded"}})
        if "[quota]" in text:
            return self.reply(429, {"error": {"code": 429, "status": "RESOURCE_EXHAUSTED", "message": "Quota exceeded for metric ... limit: 0"}})
        if "[forbidden]" in text:
            return self.reply(403, {"error": {"code": 403, "status": "PERMISSION_DENIED", "message": "Billing must be enabled for this project."}})
        if "[badreq]" in text:
            return self.reply(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT", "message": "Request contains an invalid argument."}})
        if "[safety]" in text:
            return self.reply(200, {"promptFeedback": {"blockReason": "SAFETY"}})
        if "[missing]" in text:
            return self.reply(404, {"error": {"code": 404, "status": "NOT_FOUND", "message": "models/x is not found for API version v1beta"}})
        if ":generateContent" in self.path:
            return image_reply(self)
        if self.path.startswith("/v1beta/interactions"):
            with lock:
                G["interactions"] += 1
                n = G["interactions"]
            return self.reply(200, {"id": f"int_{n}", "status": "completed", "steps": [{"type": "model_output", "content": [{"type": "video", "mime_type": "video/mp4", "uri": f"files/v{n}"}]}]})
        self.reply(404, {"error": {"code": 404, "status": "NOT_FOUND", "message": "nope"}})


class Gateway(Base):
    def do_POST(self):
        body = self.body()
        with lock:
            GW["calls"].append({"path": self.path, "token": self.headers.get("X-Treg-Token"), "key": self.headers.get("x-goog-api-key"), "body": body.decode("utf8", "replace")})
        if "/call/google-ai.image-gen." in self.path:
            return self.reply(200, {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": PNG_B64}}]}, "finishReason": "STOP"}]}, extra={"X-Treg-Call-Id": "call_gw", "X-Treg-Cost-Micro": "1000"})
        self.reply(503, {"error": "no_video_here"}, extra={"X-Treg-Error": "1"})


class Other(Base):
    def do_GET(self):
        with lock:
            OTHER["calls"].append({"path": self.path, "key": self.headers.get("x-goog-api-key"), "auth": self.headers.get("authorization")})
        self.reply(200, raw=MP4, ctype="video/mp4")


def serve(handler):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


_, OTHER_PORT = serve(Other)
_, GOOGLE_PORT = serve(Google)
_, GATEWAY_PORT = serve(Gateway)

# ------------------------------------------------------------------ app + members


def boot(log, **extra):
    # A production build ignores the test base-URL override unless the data folder holds the harness marker.
    os.makedirs(DATA, exist_ok=True)
    open(os.path.join(DATA, ".parallax-test-harness"), "w").close()
    env = {k: v for k, v in os.environ.items() if not k.endswith(("_API_KEY", "_TOKEN"))}
    env.pop("PARALLAX_SECRETS_KEY", None)
    env.update(
        TREG_MODE="live", TREG_TOKEN="gateway-secret-token", TREG_BASE_URL=f"http://127.0.0.1:{GATEWAY_PORT}", TREG_DAILY_BUDGET_USD="100000", PARALLAX_OPEN_SIGNUP="1",
        PARALLAX_GOOGLE_BASE_URL=f"http://127.0.0.1:{GOOGLE_PORT}", PARALLAX_ALLOW_TEST_GOOGLE="1",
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

    def call(self, method, path, body=None, headers=None):
        h = dict(headers or {})
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        req = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
        try:
            with self.opener.open(req, timeout=60) as res:
                raw, status = res.read(), res.status
        except urllib.error.HTTPError as err:
            raw, status = err.read(), err.code
        try:
            return status, json.loads(raw or b"{}"), raw.decode("utf8", "replace")
        except ValueError:
            return status, {}, raw.decode("utf8", "replace")

    def generate(self, model, prompt):
        s, out, _ = self.call("POST", "/api/jobs", {"modelId": model, "prompt": prompt})
        assert s == 200, (s, out)
        return out["jobs"][0]["id"]

    def wait(self, job_id, secs=90):
        end = time.time() + secs
        job = {}
        while time.time() < end:
            _, out, _ = self.call("GET", f"/api/jobs/{job_id}")
            job = out.get("job", {})
            if job.get("status") in ("succeeded", "failed", "canceled"):
                return job
            time.sleep(0.5)
        return job


def member(account=False):
    """A guest, or (account=True) a signed-up member, who can make developer keys."""
    m = Member()
    if account:
        s, out, _ = m.call("POST", "/api/auth/signup", {"email": f"gk-{os.urandom(4).hex()}@example.com", "password": "correct horse battery", "name": "Test Maker"})
    else:
        s, out, _ = m.call("POST", "/api/auth/guest")
    assert s == 200, out
    return m


def db_rows(sql, *args):
    db = sqlite3.connect(f"file:{DATA}/parallax.db?mode=ro", uri=True, timeout=5)
    try:
        return db.execute(sql, args).fetchall()
    finally:
        db.close()


def google_for(key):
    with lock:
        return [c for c in G["calls"] if c["key"] == key]


def gateway_count():
    with lock:
        return len(GW["calls"])


shutil.rmtree(DATA, ignore_errors=True)
os.makedirs(DATA)
log_path = os.path.join(LOGS, "google-key.log")
log = open(log_path, "w")
app = boot(log)
check("server up", wait_port())

A, B, C, D = member(True), member(), member(), member(True)

# ------------------------------------------------------------------ save / mask / test / remove
s, out, _ = A.call("GET", "/api/account/ai-keys/google")
check("starts not connected", s == 200 and out.get("connected") is False, str(out))

for bad in ("short", "has space in the middle of a long key value 1234", "x" * 201, "AIza\u00e9" + "a" * 30):
    s, out, _ = A.call("PUT", "/api/account/ai-keys/google", {"key": bad})
    check(f"rejects malformed key {bad[:12]!r}", s == 400, f"{s}")

s, out, raw = A.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
check("save: connected, shows last 4 only", s == 200 and out.get("connected") is True and out.get("last4") == KEY_A[-4:] and KEY_A not in raw, raw[:200])
s, out, raw = A.call("GET", "/api/account/ai-keys/google")
check("status: last4, never the key", out.get("last4") == KEY_A[-4:] and KEY_A not in raw and KEY_A[:-4] not in raw, raw[:200])
s, out, raw = A.call("GET", "/api/account")
check("account answer carries no key", KEY_A not in raw)

stored = db_rows("SELECT user_id, secret, last4 FROM member_provider_keys")
secret = stored[0][1] if stored else ""
check("ciphertext at rest (no plain key, no base64 of it)", bool(stored) and KEY_A not in secret and base64.b64encode(KEY_A.encode()).decode()[:20] not in secret and stored[0][2] == KEY_A[-4:], secret[:40])
key_file = os.path.join(DATA, "secrets.key")
check("master key file: 32 random bytes, mode 0600", os.path.exists(key_file) and os.path.getsize(key_file) == 32 and (os.stat(key_file).st_mode & 0o777) == 0o600)

s, out, raw = A.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A}, headers={"Origin": "http://evil.example"})
check("save refuses a cross-site request", s == 403, f"{s}")
s, out, _ = Member().call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
check("save needs a session", s == 401, f"{s}")

before = len(G["calls"])
s, out, raw = A.call("POST", "/api/account/ai-keys/google/test")
seen = [c for c in G["calls"][before:]]
check("test: ok, lists models, says billing is not proved", s == 200 and out.get("ok") is True and re.search(r"facturaci", out.get("message", ""), re.I) and KEY_A not in raw, raw[:300])
check("test: GET /v1beta/models with the key in the header, never in the URL", len(seen) == 1 and seen[0]["method"] == "GET" and seen[0]["path"].startswith("/v1beta/models") and seen[0]["key"] == KEY_A and "key=" not in seen[0]["path"] and KEY_A not in seen[0]["path"], str(seen))

s, out, _ = B.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
check("another prefix is accepted", s == 200 and out.get("last4") == KEY_B[-4:], str(out))
s, out, _ = B.call("DELETE", "/api/account/ai-keys/google")
check("remove: not connected again", s == 200 and out.get("connected") is False, str(out))
check("remove: row deleted", db_rows("SELECT COUNT(*) FROM member_provider_keys WHERE user_id = (SELECT id FROM users WHERE 0)")[0][0] == 0 and len(db_rows("SELECT * FROM member_provider_keys")) == 1)

s, out, _ = C.call("PUT", "/api/account/ai-keys/google", {"key": KEY_BAD})
s, out, raw = C.call("POST", "/api/account/ai-keys/google/test")
check("test: invalid key says so plainly", s == 200 and out.get("ok") is False and re.search(r"no reconoce|inv[aá]lida", out.get("message", ""), re.I), raw[:300])
C.call("DELETE", "/api/account/ai-keys/google")

limited = [Member() for _ in range(1)][0]
limited.call("POST", "/api/auth/guest")
limited.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
codes = [limited.call("POST", "/api/account/ai-keys/google/test")[0] for _ in range(14)]
check("test button is rate limited", 429 in codes, str(codes))

# ------------------------------------------------------------------ routing: images
gw0 = gateway_count()
a_job = A.generate("nano-banana-2", "a red kite")
a_done = A.wait(a_job)
a_calls = [c for c in google_for(KEY_A) if ":generateContent" in c["path"]]
check("A image: succeeded through Google with A's key", a_done.get("status") == "succeeded" and len(a_calls) == 1, f"{a_done.get('status')} {a_done.get('error')} calls={len(a_calls)}")
check("A image: gateway was not used", gateway_count() == gw0)
check("A image: model id from the catalog, key in header only", a_calls and "/models/gemini-3.1-flash-image:generateContent" in a_calls[0]["path"] and "key=" not in a_calls[0]["path"], a_calls[0]["path"] if a_calls else "")
check("A image: result file is in the library", len(a_done.get("assets", [])) == 1)

b_job = B.generate("nano-banana-2", "a blue kite")
b_done = B.wait(b_job)
with lock:
    gw_new = GW["calls"][gw0:]
check("B (no key): used the gateway, as before", b_done.get("status") == "succeeded" and len(gw_new) == 1 and gw_new[0]["token"] == "gateway-secret-token", f"{b_done.get('status')} gw={len(gw_new)}")
check("B (no key): Google got nothing for B's job", all(KEY_A not in c["body"] for c in gw_new) and not google_for(KEY_B))
check("A's key never went to the gateway", all(c["key"] is None and KEY_A not in c["body"] for c in GW["calls"]))

# B saves a key of their own: B's job uses B's key, never A's
B.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
b2 = B.wait(B.generate("nano-banana-2", "a green kite"))
check("B with own key: Google called with B's key, not A's", b2.get("status") == "succeeded" and len([c for c in google_for(KEY_B) if ":generateContent" in c["path"]]) == 1 and len([c for c in google_for(KEY_A) if ":generateContent" in c["path"]]) == 1)

# ------------------------------------------------------------------ REST API with pxk_ keys
s, out, _ = A.call("POST", "/api/developer/keys", {"name": "t"})
pxk_a = out.get("secret", "")
s, out, _ = D.call("POST", "/api/developer/keys", {"name": "t"})
pxk_d = out.get("secret", "")
check("developer keys created", pxk_a.startswith("pxk_") and pxk_d.startswith("pxk_"))
anon = Member()
gw1 = gateway_count()
s, out, raw = anon.call("POST", "/api/v1/generations", {"modelId": "nano-banana-2", "prompt": "api kite"}, headers={"Authorization": f"Bearer {pxk_a}"})
gid = (out.get("generations") or [{}])[0].get("id")
check("API job created for A", s in (200, 201, 202) and gid, f"{s} {raw[:200]}")
end = time.time() + 60
while time.time() < end and A.wait(gid, 1).get("status") not in ("succeeded", "failed"):
    pass
a_after = [c for c in google_for(KEY_A) if ":generateContent" in c["path"]]
check("pxk_ job used its owner's key (A), not the gateway", len(a_after) == 2 and gateway_count() == gw1, f"google_A={len(a_after)} gw={gateway_count() - gw1}")
s, out, raw = anon.call("POST", "/api/v1/generations", {"modelId": "nano-banana-2", "prompt": "api kite 2"}, headers={"Authorization": f"Bearer {pxk_d}"})
gid_d = (out.get("generations") or [{}])[0].get("id")
D.wait(gid_d, 60)
check("pxk_ job of a member with no key: gateway", gateway_count() == gw1 + 1 and len([c for c in google_for(KEY_A) if ":generateContent" in c["path"]]) == 2)
s, out, raw = anon.call("GET", f"/api/v1/generations/{gid}", headers={"Authorization": f"Bearer {pxk_a}"})
check("public API output carries no key", KEY_A not in raw)

# ------------------------------------------------------------------ errors: plain messages, no fallback to the gateway
gwe = gateway_count()
msgs = {}
for tag in ("[quota]", "[forbidden]", "[badreq]", "[safety]", "[missing]"):
    job = A.wait(A.generate("nano-banana-2", f"error case {tag}"))
    msgs[tag] = job.get("error", {}) if job.get("status") == "failed" else {"message": "NOT FAILED"}
check("429 / limit 0: names quota or billing", re.search(r"cuota|l[ií]mite|facturaci", msgs["[quota]"].get("message", ""), re.I), str(msgs["[quota]"]))
check("403: names permission or billing", re.search(r"permiso|facturaci|proyecto", msgs["[forbidden]"].get("message", ""), re.I), str(msgs["[forbidden]"]))
check("400: asks to change the settings", re.search(r"pedido|ajustes|rechaz", msgs["[badreq]"].get("message", ""), re.I), str(msgs["[badreq]"]))
check("blocked by safety rules: says so", re.search(r"seguridad", msgs["[safety]"].get("message", ""), re.I), str(msgs["[safety]"]))
check("model not found: says it is not available", re.search(r"no est[aá] disponible", msgs["[missing]"].get("message", ""), re.I), str(msgs["[missing]"]))
check("errors never fall back to the gateway", gateway_count() == gwe)
check("error messages never carry the key", all(KEY_A not in json.dumps(m) for m in msgs.values()))

C.call("PUT", "/api/account/ai-keys/google", {"key": KEY_BAD})
bad = C.wait(C.generate("nano-banana-2", "bad key kite"))
check("invalid key: failed with a plain message about the key", bad.get("status") == "failed" and re.search(r"clave", bad.get("error", {}).get("message", ""), re.I), str(bad.get("error")))
C.call("DELETE", "/api/account/ai-keys/google")

# ------------------------------------------------------------------ video
v_job = A.generate("google-omni-flash", "a drone over the sea")
v_done = A.wait(v_job, 120)
inter = [c for c in google_for(KEY_A) if c["path"].startswith("/v1beta/interactions")]
body = json.loads(inter[0]["body"]) if inter else {}
check("video: started once on Google with A's key", len(inter) == 1 and "key=" not in inter[0]["path"], str(len(inter)))
check("video: request translated (model, duration, resolution, aspect, uri delivery)", body.get("model") == "gemini-omni-1.2-flash" and body.get("response_format", {}).get("duration") == "5s" and body.get("response_format", {}).get("resolution") == "720p" and body.get("response_format", {}).get("aspect_ratio") in ("16:9", "9:16") and body.get("response_format", {}).get("delivery") == "uri", json.dumps(body)[:300])
polls = [c for c in google_for(KEY_A) if re.match(r"^/v1beta/files/v\d+$", c["path"])]
check("video: polled the file until ready", len(polls) >= 2, str(len(polls)))
dl = [c for c in google_for(KEY_A) if ":download" in c["path"]]
check("video: downloaded with the key in the header", len(dl) == 1 and "key=" not in dl[0]["path"], str(dl))
with lock:
    other_calls = list(OTHER["calls"])
check("video: followed the redirect, and the key never reached the other host", len(other_calls) == 1 and other_calls[0]["key"] is None and other_calls[0]["auth"] is None and KEY_A not in json.dumps(other_calls), str(other_calls))
check("video: succeeded with a video file", v_done.get("status") == "succeeded" and len(v_done.get("assets", [])) == 1 and v_done["assets"][0].get("kind") == "video", f"{v_done.get('status')} {v_done.get('error')}")
check("video: job request had no gateway call", not any("veo" in c["path"] for c in GW["calls"]))

gw_before = gateway_count()
sc, sout, sraw = A.call("POST", "/api/jobs", {"modelId": "veo-3.1-lite", "prompt": "old name"})
check("Veo with a Google key: refused before any call, says Google retired it and names the new model", sc == 409 and re.search(r"retir", sraw) and "Gemini Omni Flash" in sraw and G["interactions"] == 1 and gateway_count() == gw_before, f"{sc} {sraw[:200]}")
sc, sout, sraw = A.call("POST", "/api/jobs", {"modelId": "google-omni-flash", "prompt": "long", "values": {"duration": 99, "audio": False}})
long_job = A.wait(sout["jobs"][0]["id"]) if sc == 200 else {}
long_body = json.loads([c for c in google_for(KEY_A) if c["path"].startswith("/v1beta/interactions")][-1]["body"])
check("Omni: duration is held to Google's 15 s and there is no sound switch to misuse", long_job.get("status") == "succeeded" and long_body["response_format"]["duration"] == "15s" and "generate_audio" not in json.dumps(long_body), json.dumps(long_body)[:200])
s, out, _ = Member().call("GET", "/api/v1/models", headers={"Authorization": f"Bearer {pxk_a}"})
la = {m["id"]: m for m in out.get("models", [])}
s, out, _ = Member().call("GET", "/api/v1/models", headers={"Authorization": f"Bearer {pxk_d}"})
ld = {m["id"]: m for m in out.get("models", [])}
check("API list, member with a Google key: Omni available, Veo offline with the reason", la["google-omni-flash"]["status"] == "available" and la["veo-3.1-lite"]["status"] == "offline" and "retir" in (la["veo-3.1-lite"]["statusNote"] or ""), str(la.get("veo-3.1-lite")))
check("API list, member without one: Omni offline pointing to settings, Veo as before", ld["google-omni-flash"]["status"] == "offline" and "Configuración" in (ld["google-omni-flash"]["statusNote"] or "") and ld["veo-3.1-lite"]["status"] == "available", str(ld.get("google-omni-flash")))
sc, sout, sraw = D.call("POST", "/api/jobs", {"modelId": "google-omni-flash", "prompt": "no key"})
check("Omni without a key: refused with a pointer to settings", sc == 403 and sout["error"]["code"] == "provider_key_required", sraw[:200])
gw_before = gateway_count()
sc, sout, sraw = D.call("POST", "/api/jobs", {"modelId": "veo-3.1-lite", "prompt": "as today"})
check("Veo without a key: unchanged, goes to the gateway", sc == 200 and (D.wait(sout["jobs"][0]["id"], 60) or True) and gateway_count() > gw_before, f"{sc}")

# ------------------------------------------------------------------ restart during polling never starts a second video
with lock:
    G["hold_files"] = True
r_job = A.generate("google-omni-flash", "a long restart shot")
deadline = time.time() + 60
call_id = None
while time.time() < deadline:
    rows = db_rows("SELECT treg_call_id, status FROM jobs WHERE id = ?", r_job)
    if rows and rows[0][0]:
        call_id = rows[0][0]
        break
    time.sleep(0.3)
check("restart: operation reference saved on the job before polling", bool(call_id) and KEY_A not in call_id, str(call_id))
started = G["interactions"]
stop(app, signal.SIGKILL)
check("restart: server is down", wait_port(up=False))
with lock:
    G["hold_files"] = False
app = boot(log)
check("restart: server up again", wait_port())
r_done = A.wait(r_job, 120)
check("restart: job finished after the restart", r_done.get("status") == "succeeded", f"{r_done.get('status')} {r_done.get('error')}")
check("restart: no second video was started", G["interactions"] == started, f"{G['interactions']} vs {started}")

# ------------------------------------------------------------------ nothing leaks
rows = json.dumps(db_rows("SELECT * FROM jobs"))
check("job rows carry no key", KEY_A not in rows and KEY_B not in rows)
check("jobs table shows no key in any other table", all(KEY_A not in json.dumps(db_rows(f"SELECT * FROM {t}")) for t in ("users", "sessions", "wallet_entries") if db_rows("SELECT name FROM sqlite_master WHERE name = ?", t)))
log.flush()
logtext = open(log_path, errors="replace").read()
check("server log carries no key", KEY_A not in logtext and KEY_B not in logtext and "gateway-secret-token" not in logtext)
s, out, raw = A.call("GET", "/api/jobs?limit=50")
check("job list carries no key", KEY_A not in raw)

# ------------------------------------------------------------------ key removed while its job waits for a retry
w_member = member()
w_member.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
gw_waiting = gateway_count()
w_job = w_member.generate("nano-banana-2", "[busy503] a waiting picture")
deadline = time.time() + 20
while time.time() < deadline and not any("[busy503]" in c["body"] for c in G["calls"]):
    time.sleep(0.05)
s, out, raw = w_member.call("DELETE", "/api/account/ai-keys/google")
w_done = w_member.wait(w_job, 60)
check("key removed while waiting: the job fails and is not sent through the gateway", s == 200 and w_done.get("status") == "failed" and "clave" in json.dumps(w_done.get("error"), ensure_ascii=False) and gateway_count() == gw_waiting, f"{s} {w_done.get('status')} {w_done.get('error')} gateway {gw_waiting}->{gateway_count()}")

# ------------------------------------------------------------------ delete account removes the key
d_member = member()
d_member.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
uid = d_member.call("GET", "/api/auth/me")[1].get("user", {}).get("id")
before = db_rows("SELECT COUNT(*) FROM member_provider_keys WHERE user_id = ?", uid)[0][0]
s, out, raw = d_member.call("DELETE", "/api/account", {"confirm": "DELETE"})
after = db_rows("SELECT COUNT(*) FROM member_provider_keys WHERE user_id = ?", uid)[0][0]
check("deleting the account deletes the key", before == 1 and s == 200 and after == 0, f"{before} {s} {after}")


# ------------------------------------------------------------------ safety review fixes
L = member(account=True)
L.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
s, out, raw = L.call("GET", "/api/account/ai-keys")
g = out.get("providers", {}).get("google", {})
check("card shows default limits 30 images / 6 videos and zero usage", g.get("limits") == {"images": 30, "videos": 6} and g.get("usage") == {"images": 0, "videos": 0}, raw[:200])
for bad in (-1, 501, "x", 1.5, None):
    s, _, _ = L.call("PATCH", "/api/account/ai-keys/google/limits", {"images": bad, "videos": 1})
    check(f"limit {bad!r} is refused", s == 400, str(s))
s, out, raw = L.call("PATCH", "/api/account/ai-keys/google/limits", {"images": 3, "videos": 1})
check("member sets limits 3 and 1", s == 200 and out.get("limits") == {"images": 3, "videos": 1}, raw[:200])
s, out, raw = Member().call("PATCH", "/api/account/ai-keys/google/limits", {"images": 500, "videos": 500})
check("signed out cannot change limits", s == 401, str(s))
s, out, raw = L.call("POST", "/api/developer/keys", {"name": "limit test"})
pxk_l = out.get("secret", "")
s, out, raw = Member().call("PATCH", "/api/account/ai-keys/google/limits", {"images": 500, "videos": 500}, headers={"Authorization": f"Bearer {pxk_l}"})
check("a pxk_ key can never change the limit", s in (401, 403) and L.call("GET", "/api/account/ai-keys")[1]["providers"]["google"]["limits"] == {"images": 3, "videos": 1}, f"{s} {raw[:120]}")
gw_before = gateway_count()
s, out, raw = L.call("POST", "/api/jobs", {"modelId": "nano-banana-2", "prompt": "four at once", "count": 4})
check("a batch bigger than what is left is refused whole, 429, nothing created", s == 429 and out["error"]["code"] == "daily_limit" and "límite diario" in out["error"]["message"] and db_rows("SELECT COUNT(*) FROM jobs WHERE user_id = ?", L.call("GET", "/api/auth/me")[1]["user"]["id"])[0][0] == 0, raw[:300])
import concurrent.futures as cf
with cf.ThreadPoolExecutor(8) as pool:
    codes = list(pool.map(lambda i: L.call("POST", "/api/jobs", {"modelId": "nano-banana-2", "prompt": f"parallel {i}"})[0], range(8)))
check("8 parallel requests against a limit of 3: exactly 3 pass", codes.count(200) == 3 and codes.count(429) == 5, str(codes))
s, out, raw = L.call("GET", "/api/account/ai-keys")
check("card shows today's usage", out["providers"]["google"]["usage"]["images"] == 3, raw[:200])
s, out, raw = L.call("POST", "/api/jobs", {"modelId": "google-omni-flash", "prompt": "v1"})
if s == 200:
    L.wait(out["jobs"][0]["id"])  # the four-at-once limit answers 429 too: only an idle member proves the daily one
s2, out2, raw2 = L.call("POST", "/api/jobs", {"modelId": "google-omni-flash", "prompt": "v2"})
check("videos are counted apart: one passes, the second is refused", s == 200 and s2 == 429 and out2["error"]["code"] == "daily_limit" and "videos" in out2["error"]["message"], f"{s} {s2} {raw2[:160]}")
s, out, raw = Member().call("POST", "/api/v1/generations", {"modelId": "nano-banana-2", "prompt": "shop"}, headers={"Authorization": f"Bearer {pxk_l}"})
check("the shop gets the same 429 with the existing error shape", s == 429 and set(out.get("error", {})) >= {"code", "message"} and out["error"]["code"] == "daily_limit", raw[:300])
check("gateway budget ignores own-key jobs", gateway_count() == gw_before)
s, out, raw = D.call("POST", "/api/jobs", {"modelId": "nano-banana-2", "prompt": "no key, gateway"})
check("a member without a key is not held by anyone's limit", s == 200, raw[:200])
spent = db_rows("SELECT COUNT(*) FROM jobs WHERE own_key = 1")[0][0]
check("own-key jobs are flagged, gateway ones are not", spent >= 4 and db_rows("SELECT own_key FROM jobs WHERE prompt = 'no key, gateway'")[0][0] == 0, str(spent))

# a provider error never carries the key; a server error is not retried
j = A.wait(A.generate("nano-banana-2", "[leak] oops"))
text = json.dumps(j.get("error", {}))
check("provider error text is scrubbed of the key", j.get("status") == "failed" and KEY_A not in text and "[key]" not in text.replace("[key]", "", 0) and "?key=" not in text.replace("?key=[key]", ""), text[:300])
before = len([c for c in G["calls"] if "[err500]" in c["body"]])
j = A.wait(A.generate("nano-banana-2", "[err500] x"))
sent = len([c for c in G["calls"] if "[err500]" in c["body"]]) - before
check("a 500 is sent once and never retried, and says it may have run", j.get("status") == "failed" and sent == 1 and "no sabemos" in j.get("error", {}).get("message", ""), f"{sent} {j.get('error')}")
j = A.wait(A.generate("nano-banana-2", "[quota] y"))
check("a quota refusal still fails cleanly", j.get("status") == "failed")


# ------------------------------------------------------------------ a damaged or missing secrets.key
stop(app)
check("server stopped for the secrets.key check", wait_port(up=False))
keyfile = os.path.join(DATA, "secrets.key")
with open(keyfile, "wb") as fh:
    fh.write(b"short")
app = boot(log)
check("server up with a damaged secrets.key", wait_port())
s, out, raw = A.call("GET", "/api/account/ai-keys")
check("damaged key: the app answers, the card says to paste again", s == 200 and out["providers"]["google"].get("unreadable") is True, raw[:200])
s, out, raw = A.call("POST", "/api/account/ai-keys/google/test")
check("damaged key: Probar answers without a 500", s == 200 and out.get("ok") is False, f"{s} {raw[:200]}")
s, out, raw = A.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
check("damaged key: saving a new key recovers cleanly", s == 200, raw[:200])
s, out, raw = A.call("GET", "/api/account/ai-keys")
check("damaged key: the card is readable again, damaged file kept aside", out["providers"]["google"].get("unreadable") is False and any(n.startswith("secrets.key.damaged-") for n in os.listdir(DATA)), raw[:200])
stop(app)
check("server stopped after the secrets.key check", wait_port(up=False))
os.remove(keyfile)
app = boot(log)
check("server up with a missing secrets.key", wait_port())
s, out, raw = A.call("GET", "/api/account/ai-keys")
check("missing key: no new file is invented by reading, card asks to paste again", s == 200 and out["providers"]["google"].get("unreadable") is True and not os.path.exists(keyfile), raw[:200])
s, out, raw = A.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
check("missing key: saving creates one and works", s == 200 and os.path.exists(keyfile), raw[:200])
stop(app)
check("server stopped after the missing-key check", wait_port(up=False))

# ------------------------------------------------------------------ the test override gate (pure function, no network)
gate = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", """
import { testOverrideAllowed as ok } from './src/lib/test-gate.ts';
const r = [ok({allowFlag:'1',nodeEnv:'production',markerPresent:false}), ok({allowFlag:'1',nodeEnv:'production',markerPresent:true}), ok({allowFlag:'1',nodeEnv:'development',markerPresent:false}), ok({allowFlag:undefined,nodeEnv:'development',markerPresent:true})];
console.log(JSON.stringify(r));
"""], cwd=APP, capture_output=True, text=True)
check("production ignores the override unless the harness marker is present", gate.stdout.strip() == "[false,true,true,false]", gate.stdout + gate.stderr[:200])

# ------------------------------------------------------------------ master key from the environment, and a refused base URL
stop(app)
check("server stopped for config checks", wait_port(up=False))
app = boot(log, PARALLAX_SECRETS_KEY="env-master-secret-" + "k" * 32)
check("server up with PARALLAX_SECRETS_KEY", wait_port())
env_member = member()
env_member.call("PUT", "/api/account/ai-keys/google", {"key": KEY_B})
s, out, raw = env_member.call("POST", "/api/account/ai-keys/google/test")
check("env master key: save and test work", out.get("ok") is True, raw[:200])
s, out, raw = A.call("POST", "/api/account/ai-keys/google/test")
check("keys saved under the file key cannot be read with another master key", out.get("ok") is False and re.search(r"volv|guard|no pudimos", out.get("message", ""), re.I) and KEY_A not in raw, raw[:300])
stop(app)
check("server stopped again", wait_port(up=False))
before_calls = len(G["calls"])
app = boot(log, PARALLAX_GOOGLE_BASE_URL="https://evil.invalid", PARALLAX_SECRETS_KEY="")
check("server up with a non-loopback override", wait_port())
A.call("PUT", "/api/account/ai-keys/google", {"key": KEY_A})
s, out, raw = A.call("POST", "/api/account/ai-keys/google/test")
check("a non-loopback Google address is refused, not used", out.get("ok") is False and len(G["calls"]) == before_calls, raw[:300])
stop(app)

print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
