"""Account API in mock mode: profile, preferences, sessions, sign-in details and deletion. Usage: account.py <base-url>"""
import http.cookiejar
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = sys.argv[1].rstrip("/")
results = []


class Member:
    """One browser: its own cookie jar."""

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
                payload, status = res.read(), res.status
        except urllib.error.HTTPError as err:
            payload, status = err.read(), err.code
        try:
            return status, json.loads(payload or b"{}")
        except ValueError:
            return status, {"_text": payload[:200].decode("utf8", "replace")}


def check(name, ok, detail=""):
    ok = bool(ok)
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


def code(out):
    return out.get("error", {}).get("code")


def signup(m, password="correct horse battery"):
    email = f"acct-{uuid.uuid4().hex[:8]}@example.com"
    s, out = m.call("POST", "/api/auth/signup", {"email": email, "password": password, "name": "Test Maker"})
    return s, out, email


anon = Member()
for _ in range(90):
    try:
        if anon.call("GET", "/api/auth/me")[0] == 200:
            break
    except Exception:
        pass
    time.sleep(1)

# --- signed out ------------------------------------------------------------------------
s, _ = anon.call("GET", "/api/account")
check("signed out: account is 401", s == 401, f"{s}")
for old in ("/api/billing/plans", "/api/wallet", "/api/account/referral"):
    check(f"old billing route {old} is gone", anon.call("GET", old)[0] == 404, old)

# --- profile ---------------------------------------------------------------------------
a, b = Member(), Member()
s, out, a_email = signup(a)
check("member A signs up", s == 200, f"{s}")
s, out, b_email = signup(b)
check("member B signs up", s == 200, f"{s}")
s, acct = a.call("GET", "/api/account")
check("account: overview", s == 200 and acct["user"]["email"] == a_email and "subscription" not in acct and acct["preferences"]["theme"] == "system", f"{s} {str(acct)[:160]}")
a_handle = f"maker{uuid.uuid4().hex[:6]}"
s, out = a.call("PATCH", "/api/account/profile", {"name": "  Ada   Maker ", "bio": "I make short films.", "handle": a_handle.upper()})
check("profile: update name, bio, handle", s == 200 and out["user"]["name"] == "Ada Maker" and out["user"]["handle"] == a_handle and out["user"]["bio"] == "I make short films.", f"{s} {str(out)[:160]}")
s, out = b.call("PATCH", "/api/account/profile", {"handle": a_handle})
check("profile: handle taken is 409", s == 409 and code(out) == "handle_taken", f"{s} {code(out)}")
s, out = a.call("PATCH", "/api/account/profile", {"handle": "a!"})
check("profile: bad handle is 400", s == 400, f"{s}")
s, out = a.call("PATCH", "/api/account/profile", {"handle": "admin"})
check("profile: reserved handle refused", s == 409, f"{s}")
s, out = a.call("PATCH", "/api/account/profile", {"name": 42})
check("profile: wrong type is 400", s == 400, f"{s}")
s, out = a.call("PATCH", "/api/account/profile", {"bio": "x" * 301})
check("profile: long bio is 400", s == 400, f"{s}")
s, out = b.call("GET", f"/api/account/handle?handle={a_handle}")
check("handle check: taken", s == 200 and out["available"] is False, str(out))
s, out = b.call("GET", f"/api/account/handle?handle=free-{uuid.uuid4().hex[:6]}")
check("handle check: free", s == 200 and out["available"] is True, str(out))

# A generation, for the avatar and the usage numbers.
s, out = a.call("POST", "/api/jobs", {"modelId": "flux-schnell", "prompt": "a lighthouse at dusk"})
job = (out.get("jobs") or [{}])[0]
for _ in range(120):
    s, j = a.call("GET", f"/api/jobs/{job.get('id')}")
    if j.get("job", {}).get("status") in ("succeeded", "failed", "canceled"):
        break
    time.sleep(0.5)
asset = (j.get("job", {}).get("assets") or [{}])[0]
check("setup: one generated image", j.get("job", {}).get("status") == "succeeded" and asset.get("kind") == "image", str(j)[:160])
s, out = a.call("PATCH", "/api/account/profile", {"avatarAssetId": asset.get("id")})
check("profile: own image as avatar", s == 200 and out["user"]["avatarUrl"] == f"/api/assets/{asset.get('id')}/file", f"{s} {str(out)[:120]}")
s, out = b.call("PATCH", "/api/account/profile", {"avatarAssetId": asset.get("id")})
check("privacy: someone else's image as avatar is 404", s == 404, f"{s}")
avatar_file = f"/api/assets/{asset.get('id')}/file"
check("profile: other members can load the avatar", b.call("GET", avatar_file)[0] == 200 and Member().call("GET", avatar_file)[0] == 200)
s, out = a.call("PATCH", "/api/account/profile", {"avatarAssetId": None})
check("profile: clear avatar", s == 200 and out["user"]["avatarUrl"] is None, f"{s}")
check("privacy: a cleared avatar is private again", b.call("GET", avatar_file)[0] == 404 and a.call("GET", avatar_file)[0] == 200)

# --- preferences -----------------------------------------------------------------------
s, out = a.call("PATCH", "/api/account/preferences", {"theme": "dark", "defaultPrivacy": "public", "notices": {"productNews": True}})
p = out.get("preferences", {})
check("prefs: update and merge notices", s == 200 and p.get("theme") == "dark" and p.get("defaultPrivacy") == "public" and p["notices"]["productNews"] is True and p["notices"]["jobFinished"] is True, str(out)[:200])
s, out = a.call("PATCH", "/api/account/preferences", {"theme": "neon"})
check("prefs: bad value is 400", s == 400, f"{s}")
s, out = a.call("PATCH", "/api/account/preferences", {"favouriteColour": "red"})
check("prefs: unknown key is 400", s == 400, f"{s}")
s, out = b.call("GET", "/api/account/preferences")
check("privacy: B sees own defaults, not A's", s == 200 and out["preferences"]["theme"] == "system", str(out)[:120])

# --- sessions --------------------------------------------------------------------------
a2 = Member()
s, out = a2.call("POST", "/api/auth/login", {"email": a_email, "password": "correct horse battery"})
check("sessions: second device signs in", s == 200, f"{s}")
s, out = a.call("GET", "/api/account/sessions")
sess = out.get("sessions", [])
check("sessions: both listed, one current", s == 200 and len(sess) == 2 and sum(1 for x in sess if x["current"]) == 1, str(out)[:200])
check("sessions: each says device and last active", all(isinstance(x.get("device"), str) and isinstance(x.get("lastSeenAt"), int) and x["lastSeenAt"] >= x["createdAt"] for x in sess), str(sess)[:200])
ua = Member()
s, out = ua.call("POST", "/api/auth/login", {"email": a_email, "password": "correct horse battery"}, headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36"})
named = [x.get("device") for x in a.call("GET", "/api/account/sessions")[1].get("sessions", [])]
check("sessions: a browser is named", s == 200 and "Chrome on macOS" in named, str(named))
ua.call("POST", "/api/auth/logout", {})
other_id = next((x["id"] for x in sess if not x["current"]), "")
mine_id = next((x["id"] for x in sess if x["current"]), "")
s, out = b.call("DELETE", f"/api/account/sessions/{other_id}")
check("privacy: B cannot sign out A's session", s == 404, f"{s}")
s, out = a.call("DELETE", f"/api/account/sessions/{mine_id}")
check("sessions: cannot revoke this one by id", s == 400, f"{s}")
s, out = a.call("DELETE", f"/api/account/sessions/{other_id}")
check("sessions: revoke one", s == 200, f"{s}")
check("sessions: that device is signed out", a2.call("GET", "/api/auth/me")[1].get("user") is None)
a2.call("POST", "/api/auth/login", {"email": a_email, "password": "correct horse battery"})
s, out = a.call("DELETE", "/api/account/sessions")
check("sessions: sign out the others", s == 200 and out.get("signedOut") == 1 and a2.call("GET", "/api/auth/me")[1].get("user") is None, f"{s} {out}")
check("sessions: this device stays in", a.call("GET", "/api/auth/me")[1].get("user") is not None)

# --- email and password ----------------------------------------------------------------
s, out = a.call("POST", "/api/account/email", {"email": b_email, "password": "correct horse battery"})
check("email: taken is 409", s == 409, f"{s}")
s, out = a.call("POST", "/api/account/email", {"email": "new@example", "password": "correct horse battery"})
check("email: invalid is 400", s == 400, f"{s}")
s, out = a.call("POST", "/api/account/email", {"email": f"new-{a_email}", "password": "wrong password"})
check("email: wrong password is 403", s == 403, f"{s}")
a_email = f"new-{a_email}"
s, out = a.call("POST", "/api/account/email", {"email": a_email.upper(), "password": "correct horse battery"})
check("email: changed", s == 200 and out["user"]["email"] == a_email, f"{s} {str(out)[:120]}")
s, out = a.call("POST", "/api/account/password", {"currentPassword": "nope nope nope", "newPassword": "another long phrase"})
check("password: wrong current is 403", s == 403, f"{s}")
s, out = a.call("POST", "/api/account/password", {"currentPassword": "correct horse battery", "newPassword": "short"})
check("password: too short is 400", s == 400, f"{s}")
s, out = a.call("POST", "/api/account/password", {"currentPassword": "correct horse battery", "newPassword": "another long phrase"})
check("password: changed", s == 200 and out.get("changed") is True, f"{s}")
s, out = a2.call("POST", "/api/auth/login", {"email": a_email, "password": "another long phrase"})
check("password: new one signs in", s == 200, f"{s}")
guest = Member()
guest.call("POST", "/api/auth/guest")
s, out = guest.call("POST", "/api/account/password", {"currentPassword": "", "newPassword": "another long phrase"})
check("password: guests are told to sign up", s == 409, f"{s}")
s, out = a.call("POST", "/api/account/password", {"currentPassword": "another long phrase", "newPassword": "third long phrase"}, headers={"Origin": "https://evil.example"})
check("cross-site write refused", s == 403, f"{s}")

# --- delete ----------------------------------------------------------------------------
s, out = a.call("DELETE", "/api/account", {"password": "another long phrase"})
check("delete: needs DELETE typed", s == 400, f"{s}")
s, out = a.call("DELETE", "/api/account", {"password": "wrong", "confirm": "DELETE"})
check("delete: wrong password is 403", s == 403, f"{s}")
s, out = a.call("DELETE", "/api/account", {"password": "another long phrase", "confirm": "DELETE"})
check("delete: account removed", s == 200 and out.get("deleted") is True, f"{s} {out}")
check("delete: signed out everywhere", a.call("GET", "/api/account")[0] == 401 and a2.call("GET", "/api/account")[0] == 401)
s, out = anon.call("POST", "/api/auth/login", {"email": a_email, "password": "another long phrase"})
check("delete: cannot sign in again", s == 400, f"{s}")
s, out = b.call("GET", "/api/account")
check("delete: B keeps their account", s == 200, f"{s}")
s, out = guest.call("DELETE", "/api/account", {"confirm": "DELETE"})
check("delete: guest needs no password", s == 200, f"{s} {out}")

print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
