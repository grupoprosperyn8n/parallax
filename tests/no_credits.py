"""Guard: no credits, plans, prices or payments anywhere in the interface.

Usage: python3 tests/no_credits.py <base-url> [source-root]

Two scans, both against the same list of banned words:
  1. Source: every user-visible string (string literals and JSX text) in src/content, src/components,
     src/app (pages, not API routes) and the message strings in src/server.
  2. Rendered: the HTML of every page that does not need a login, with scripts removed.
Also checks that the old sales routes redirect to /explore instead of rendering.

Every exception is listed in ALLOWED with the reason it is not a sale.
"""
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.request

BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ""
ROOT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BANNED = re.compile(
    r"""cr[eé]dit|precio|\bpric(e|es|ed|ing)\b|billetera|wallet|recarg|top[\s-]?up|upgrade|mejorar\s+(el\s+)?plan"""
    r"""|\b17\s?%|enterprise|\bempresas?\b|\bplanes\b|\bplan\s+(gratis|free|pro|plus|studio)\b|(cambiar de|ver|elegir)\s+plan"""
    r"""|econ[oó]mic|barat[oa]|\bgratis\b|\bfree\b|sin tarjeta|\bsaldo\b|reembols|\brefund|\bcobr[oóaá]|\bcosto\b|\bpagar\b|\bpagos?\b|suscripci""",
    re.I,
)

# (file contains, text matches, reason). A string is skipped only when both match.
ALLOWED = [
    ("components/ads/", r"precio", "Ads Studio: the price of the advertiser's own product, a field of the ad copy"),
    ("content/ads.ts", r"precio", "Ads Studio: the price of the advertiser's own product"),
    ("server/ads/", r"pric|precio", "Ads Studio: the advertiser's own product price in the ad text, and a developer check that a format has a fixed recipe"),
    ("server/apps/check.ts", r"price", "developer check run by scripts, never shown"),
    ("server/developer/openapi.ts", r"insufficient_credits", "the error code is part of the public REST contract an external shop depends on"),
    ("content/ai-keys.ts", r"tu cuenta|la cuenta de esa clave", "own provider key: the member must know that Google or WaveSpeed bills them, not Parallax"),
    ("server/google/api.ts", r"tu proyecto de google|no se reintent", "a message about the member's own Google account"),
    ("server/wavespeed/api.ts", r"wavespeed", "a message about the member's own WaveSpeed account"),
]

failures = []
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))


def flat(text):
    """Lowercase without accents, so a banned word cannot hide behind an accent."""
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


def allowed(path, text):
    return any(part in path and re.search(rx, text, re.I) for part, rx, _why in ALLOWED)


def hit(text):
    m = BANNED.search(text) or BANNED.search(flat(text))
    return m.group(0) if m else None


# ------------------------------- source scan ---------------------------------

STRING = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|`(?:[^`\\]|\\.)*`', re.S)
JSX_TEXT = re.compile(r">([^<>{}\n][^<>{}]*)<")
IDENT = re.compile(r"^[a-z0-9_.\-/#:?=&]+$")


def strip_comments(src):
    src = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), src, flags=re.S)
    return re.sub(r"(?<![:\"'`\\])//[^\n]*", "", src)


SQL = re.compile(r"^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|PRAGMA|WITH)\b", re.I)


def visible_strings(src, server, jsx):
    src = strip_comments(src)
    src = re.sub(r"^\s*import .*?;\s*$", "", src, flags=re.M | re.S)
    src = re.sub(r"^\s*export .* from .*;\s*$", "", src, flags=re.M)
    for m in STRING.finditer(src):
        s = m.group(0)[1:-1]
        if not s.strip() or s.startswith(("@/", "./", "../", "/api/", "next/")) or IDENT.match(s):
            continue
        if SQL.match(s) or s.startswith(("linear-gradient", "radial-gradient")):
            continue  # a query or a style, not text on a screen
        if server and not re.search(r"\s", s):
            continue  # a field name or a code, not a message
        yield s
    for m in (JSX_TEXT.finditer(src) if jsx else []):
        s = m.group(1).strip()
        if s:
            yield s


def source_files():
    for sub in ("src/content", "src/components", "src/app", "src/server", "src/registry", "src/lib", "src/config"):
        for dirpath, _dirs, files in os.walk(os.path.join(ROOT, sub)):
            if os.sep + "api" + os.sep in dirpath + os.sep and sub == "src/app":
                continue
            for name in files:
                if name.endswith((".ts", ".tsx")):
                    yield os.path.join(dirpath, name)


def scan_source():
    found = []
    for path in source_files():
        rel = os.path.relpath(path, ROOT)
        server = rel.startswith(("src/server", "src/registry", "src/lib", "src/config"))
        with open(path, encoding="utf-8") as f:
            src = f.read()
        for s in visible_strings(src, server, path.endswith('.tsx')):
            w = hit(s)
            if w and not allowed(rel, s):
                found.append(f"{rel}: [{w}] {s[:90]!r}")
    return found


# ------------------------------- rendered scan -------------------------------


def routes():
    out = ["/"]
    app = os.path.join(ROOT, "src/app")
    for dirpath, _dirs, files in os.walk(app):
        if "page.tsx" not in files:
            continue
        rel = os.path.relpath(dirpath, app)
        if rel == "." or "[" in rel or rel.startswith("api"):
            continue
        out.append("/" + rel.replace(os.sep, "/"))
    return sorted(set(out))


class NoFollow(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def get(path, follow=True):
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(NoFollow)
    try:
        with opener.open(BASE + path, timeout=60) as res:
            return res.status, res.read().decode("utf8", "replace"), res.headers
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf8", "replace"), err.headers


def visible_html(html):
    keep = re.findall(r'(?:alt|aria-label|title|placeholder|content)="([^"]*)"', html)
    body = re.sub(r"<(script|style|svg)\b.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", "\n", body)
    return [t.strip() for t in text.splitlines() + keep if t.strip()]


def scan_rendered():
    found = []
    pages = routes()
    for path in pages:
        status, html, _ = get(path)
        if status >= 500:
            found.append(f"{path}: status {status}")
            continue
        for t in visible_html(html):
            w = hit(t)
            if w:
                found.append(f"{path}: [{w}] {t[:90]!r}")
    return found, len(pages)


# ----------------------------------- run -------------------------------------

source_hits = scan_source()
for h in source_hits[:int(os.environ.get("SHOW", "60"))]:
    print("  " + h)
check("source: no credits, plans, prices or payments in any visible string", not source_hits, f"{len(source_hits)} found")

if BASE:
    rendered_hits, n = scan_rendered()
    for h in rendered_hits[:60]:
        print("  " + h)
    check(f"rendered: {n} pages without a login show none of it", not rendered_hits, f"{len(rendered_hits)} found")
    for old in ("/pricing", "/enterprise", "/wallet", "/invite", "/pricing/anything"):
        status, _body, headers = get(old, follow=False)
        check(f"{old} redirects to /explore", status in (301, 302, 307, 308) and (headers.get("location") or "").endswith("/explore"), f"{status} {headers.get('location')}")

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
