// Crawl every page, signed out and signed in, and check that nothing about credits, plans, prices or
// payments is on screen and that no page scrolls sideways. Usage: no_credits.mjs <base-url> <out-dir> [width height]
//
// It also opens the menus that hold account and nav links (the nav menus, the account menu, the phone
// menu, the search window) and reads those. Set SHOTS=1 to also save a picture of each page.
import { readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, scenario } from "./browser.mjs";

const [base = "http://127.0.0.1:3190", out = "ui-shots/no-credits", w = "1440", h = "900"] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
const app = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "app");

// Words that must not appear anywhere a person can read them. Same list as tests/no_credits.py.
const BANNED = new RegExp(
  [
    "cr[eé]dit", "precio", "\\bpric(e|es|ed|ing)\\b", "billetera", "wallet", "recarg", "top[\\s-]?up", "upgrade", "mejorar\\s+(el\\s+)?plan",
    "\\b17\\s?%", "enterprise", "\\bempresas?\\b", "\\bplanes\\b", "\\bplan\\s+(gratis|free|pro|plus|studio)\\b", "(cambiar de|ver|elegir)\\s+plan",
    "econ[oó]mic", "\\bgratis\\b", "\\bfree\\b", "sin tarjeta", "\\bsaldo\\b", "reembols", "\\brefund", "\\bcobr[oóaá]", "\\bcosto\\b", "\\bpagar\\b",
    "\\bpagos?\\b", "suscripci",
  ].join("|"),
  "i",
);
// Where a banned word is not a sale. Each one says why.
const ALLOWED = [
  [/^\/ads/, /precio/i, "Ads Studio: the price of the advertiser's own product"],
];

function routes() {
  const found = ["/"];
  const walk = (dir, rel) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (!statSync(p).isDirectory() || name === "api" || name.startsWith("[")) continue;
      const next = `${rel}/${name}`;
      if (readdirSync(p).includes("page.tsx")) found.push(next);
      walk(p, next);
    }
  };
  walk(app, "");
  return found.sort();
}

const api = (path, init) => fetch(base + path, init).then((r) => r.json()).catch(() => ({}));

const b = await launch({ width, height, out });
const problems = [];
let pages = 0;

/** Everything a person can read on the page right now. */
const readable = () =>
  b.evaluate(`(() => {
    const out = [document.title, document.body.innerText];
    for (const el of document.querySelectorAll("[aria-label],[title],[placeholder],img[alt]")) {
      for (const a of ["aria-label", "title", "placeholder", "alt"]) if (el.getAttribute(a)) out.push(el.getAttribute(a));
    }
    for (const m of document.querySelectorAll('meta[name="description"],meta[property^="og:"]')) out.push(m.content);
    return out.join("\\n");
  })()`);

const overflow = () => b.evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);

async function inspect(label, path) {
  const text = await readable();
  pages++;
  for (const line of text.split("\n")) {
    const m = BANNED.exec(line);
    if (!m) continue;
    if (ALLOWED.some(([where, what]) => where.test(path) && what.test(line))) continue;
    problems.push(`${label} ${path}: [${m[0]}] ${line.trim().slice(0, 100)}`);
  }
  const wide = await overflow();
  if (wide > 1) problems.push(`${label} ${path}: scrolls sideways by ${wide}px at ${width}`);
}

async function visit(label, path) {
  await b.goto(base + path);
  await b.sleep(500);
  if (process.env.SHOTS) await b.shot(`${label}${path.replace(/[^a-z0-9]+/gi, "-")}`);
  await inspect(label, path);
}

const dynamic = async () => {
  const list = [];
  const apps = await api("/api/apps");
  if (apps.apps?.[0]) list.push(`/apps/${apps.apps[0].id}`);
  const contests = await api("/api/community/contests");
  if (contests.contests?.[0]) list.push(`/contests/${contests.contests[0].slug}`);
  return list;
};

const pagesList = [...routes(), ...(await dynamic())];

await scenario(b, [
  ["signed out: every page", async () => {
    for (const p of pagesList) await visit("out", p);
    return `${pages} pages`;
  }],
  ["signed out: the nav menus and the search window", async () => {
    await b.goto(base + "/");
    for (const id of ["Imagen", "Video", "Audio"]) {
      try {
        await b.click("button", id);
        await b.sleep(400);
        await inspect(`menu ${id}`, "/");
      } catch {}
      await b.key("Escape");
    }
    try {
      await b.click("button", "Buscar");
      await b.sleep(500);
      await inspect("search", "/");
      await b.key("Escape");
    } catch {}
  }],
  ["signed out: the phone menu", async () => {
    if (width >= 900) return "skipped: wide window";
    await b.goto(base + "/");
    await b.click("button", "Abrir menú");
    await b.sleep(400);
    await inspect("phone menu", "/");
    await b.key("Escape");
  }],
  ["signed in: every page", async () => {
    await b.goto(base + "/");
    await b.evaluate(
      `fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "crawl-" + Date.now() + "@example.com", password: "correct horse battery", name: "Crawler" }) }).then((r) => r.status)`,
    );
    for (const p of pagesList) await visit("in", p);
    return `${pages} pages in total`;
  }],
  ["signed in: the account menu, the phone menu and the bell", async () => {
    await b.goto(base + "/image");
    await b.sleep(600);
    try {
      await b.click("button", "Tu cuenta");
      await b.sleep(500);
      if (process.env.SHOTS) await b.shot("account-menu");
      await inspect("account menu", "/image");
      await b.key("Escape");
    } catch (e) {
      problems.push(`account menu did not open: ${e.message}`);
    }
    if (width < 900) {
      await b.click("button", "Abrir menú");
      await b.sleep(400);
      await inspect("phone menu (member)", "/image");
      await b.key("Escape");
    }
    try {
      await b.click("button", "Notificaciones");
      await b.sleep(400);
      await inspect("bell", "/image");
    } catch {}
  }],
  ["nothing banned and nothing sideways", async () => {
    if (problems.length) throw new Error(`\n  ${problems.slice(0, 40).join("\n  ")}\n  ${problems.length} in all over ${pages} pages`);
    return `${pages} pages and menus checked`;
  }],
]).then((ok) => {
  b.close().then(() => process.exit(ok ? 0 : 1));
});
