// The member's own pages: settings and notification settings.
// Run it with: python3 tests/run.py tests/ui/account.mjs
// (the runner starts the app in mock mode and calls: node tests/ui/account.mjs <base-url> <out-dir> [width] [height])
import { launch, scenario } from "./browser.mjs";

const [base, out, W = "1440", H = "900"] = process.argv.slice(2);
const b = await launch({ width: Number(W), height: Number(H), out });
const stamp = Date.now().toString(36);
const email = `ada-${stamp}@example.com`;
const password = "a-long-password-1";
const handle = `ada-${stamp}`.slice(0, 20);

/** Focus a field, select what is in it, and type over it. */
async function fill(selector, text) {
  await b.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: "center" }); e.focus(); e.select?.(); })()`);
  await b.type(text);
}
const text = () => b.evaluate(`document.body.innerText`);
const has = (t) => `document.body.innerText.includes(${JSON.stringify(t)})`;
async function noSideways() {
  if (await b.evaluate(`document.documentElement.scrollWidth > window.innerWidth + 1`)) throw new Error("page is wider than the window");
}
async function post(path, body, credentials = "same-origin") {
  return JSON.parse(
    await b.evaluate(
      `fetch(${JSON.stringify(path)}, { method: "POST", credentials: ${JSON.stringify(credentials)}, headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify(body ?? {}))} }).then(async (r) => JSON.stringify({ status: r.status, body: await r.json().catch(() => null) }))`,
    ),
  );
}

let ok = false;
try {
  ok = await scenario(b, [
    ["signed out: settings explains itself and asks to sign in", async () => {
      await b.goto(`${base}/settings`);
      await b.until(has("Tus ajustes están acá"), 10000, "sign-in card");
      await b.sleep(300);
      await b.shot("01-settings-signed-out");
      const t = await text();
      if (!t.includes("Crear cuenta") || !t.includes("Iniciar sesión")) throw new Error("no way in");
      await noSideways();
    }],
    ["signed out: notifications explain themselves, and the old wallet and invite pages are gone", async () => {
      for (const [path, want] of [["/settings/notifications", "Elegí de qué querés enterarte"]]) {
        await b.goto(`${base}${path}`);
        await b.until(has(want), 10000, want);
        await noSideways();
      }
      for (const old of ["/wallet", "/invite", "/pricing"]) {
        await b.goto(`${base}${old}`);
        await b.until(`location.pathname === "/explore"`, 10000, `${old} sends the visitor to /explore`);
      }
      await b.shot("02-old-pages-redirect");
    }],
    ["Log in opens the shared sign-in window", async () => {
      await b.click("button", "Iniciar sesión");
      await b.until(`!!document.querySelector('[role="dialog"]')`, 5000, "dialog");
      await b.sleep(300);
      await b.shot("03-login-dialog");
      await b.key("Escape");
      await b.until(`!document.querySelector('[role="dialog"]')`, 3000, "closed");
    }],
    ["a guest sees settings with a create-account banner", async () => {
      const r = await post("/api/auth/guest");
      if (r.status !== 200) throw new Error(`guest: ${r.status}`);
      await b.goto(`${base}/settings`);
      await b.until(has("Estás usando una cuenta de invitado"), 10000, "guest banner");
      await b.until(has("Las cuentas de invitado no tienen correo ni contraseña"), 5000, "guest sign-in card");
      await b.sleep(300);
      await b.shot("04-settings-guest");
      await post("/api/auth/logout");
    }],
    ["sign up and open settings", async () => {
      const r = await post("/api/auth/signup", { email, password, name: "Ada Maker" });
      if (r.status !== 200) throw new Error(`signup: ${r.status} ${JSON.stringify(r.body)}`);
      await b.goto(`${base}/settings`);
      await b.until(`!!document.querySelector('input[autocomplete="name"]')`, 10000, "profile form");
      await b.sleep(500);
      await b.shot("05-settings");
      const t = await text();
      for (const want of ["Perfil", "Inicio de sesión", "Dispositivos", "Preferencias", "Eliminar cuenta"]) if (!t.includes(want)) throw new Error(`settings lacks "${want}"`);
      if ((await b.evaluate(`document.querySelector('input[autocomplete="name"]').value`)) !== "Ada Maker") throw new Error("name not filled in");
      await noSideways();
    }],
    ["the side list moves between sections", async () => {
      const links = await b.evaluate(`[...document.querySelectorAll('nav[aria-label="Cuenta"] a')].filter((a) => a.getClientRects().length).map((a) => a.getAttribute("href")).join(" ")`);
      for (const want of ["/settings#profile", "/settings/notifications",]) if (!links.includes(want)) throw new Error(`side list lacks ${want}: ${links}`);
      return links;
    }],
    ["the handle check answers while typing", async () => {
      await fill('input[autocomplete="username"]', "admin");
      await b.until(`[...document.querySelectorAll("[aria-live]")].some((e) => /tomado|reservado|no está disponible/i.test(e.textContent))`, 6000, "taken message");
      await fill('input[autocomplete="username"]', handle);
      await b.until(has("Ese nombre de usuario está disponible."), 6000, "free message");
      await b.shot("06-handle-free");
    }],
    ["save the profile", async () => {
      await fill('input[autocomplete="name"]', "Ada Lovelace");
      await fill("textarea", "I make short films about machines.");
      await b.click('section#profile button[type="submit"]');
      await b.until(`document.querySelector("section#profile")?.innerText.includes("Guardado.")`, 6000, "saved line");
      await b.shot("07-profile-saved");
      const me = JSON.parse(await b.evaluate(`fetch("/api/auth/me").then((r) => r.text())`));
      if (me.user.name !== "Ada Lovelace" || me.user.handle !== handle) throw new Error(`profile is ${me.user.name} @${me.user.handle}`);
    }],
    ["a wrong password is refused with the server's words", async () => {
      await fill('input[type="email"]', `new-${email}`);
      await fill('form[aria-label="Cambiar correo"] input[type="password"]', "not-my-password");
      await b.click('form[aria-label="Cambiar correo"] button[type="submit"]');
      await b.until(`!!document.querySelector('form[aria-label="Cambiar correo"] [role="alert"]')`, 6000, "error line");
      await b.shot("08-email-error");
    }],
    ["change the password", async () => {
      await fill('form[aria-label="Cambiar contraseña"] input[autocomplete="current-password"]', password);
      await fill('form[aria-label="Cambiar contraseña"] input[autocomplete="new-password"]', `${password}-2`);
      await b.click('form[aria-label="Cambiar contraseña"] button[type="submit"]');
      await b.until(`document.querySelector('form[aria-label="Cambiar contraseña"]').innerText.includes("Contraseña actualizada")`, 6000, "changed line");
    }],
    ["sign out another device", async () => {
      const r = await post("/api/auth/login", { email, password: `${password}-2` }, "omit");
      if (r.status !== 200) throw new Error(`second login: ${r.status}`);
      await b.reload();
      await b.until(`!!document.querySelector('section#sessions button[aria-label^="Cerrar sesión:"]')`, 8000, "other session row");
      await b.evaluate(`document.querySelector("section#sessions").scrollIntoView()`);
      await b.sleep(200);
      await b.shot("09-sessions");
      await b.click('section#sessions button[aria-label^="Cerrar sesión:"]');
      await b.until(`document.querySelector("section#sessions").innerText.includes("Ese dispositivo cerró sesión.")`, 6000, "signed out line");
      await b.until(`document.querySelector("section#sessions").innerText.includes("Solo este dispositivo")`, 6000, "only this device");
    }],
    ["preferences save as they change", async () => {
      await b.click('section#preferences [role="radio"]', "Claro");
      await b.until(`document.querySelector("section#preferences").innerText.includes("Guardado.")`, 6000, "saved");
      const prefs = JSON.parse(await b.evaluate(`fetch("/api/account/preferences").then((r) => r.text())`));
      if (prefs.preferences.theme !== "light") throw new Error(`theme is ${prefs.preferences.theme}`);
      await b.shot("10-preferences");
    }],
    ["notification switches save as they flip", async () => {
      await b.goto(`${base}/settings/notifications`);
      await b.until(`document.querySelectorAll('button[role="switch"]').length >= 5`, 10000, "switches");
      await b.sleep(300);
      await b.shot("11-notifications");
      const label = await b.evaluate(`[...document.querySelectorAll('button[role="switch"]')].find((s) => !s.disabled && s.getAttribute("aria-checked") === "true").getAttribute("aria-label")`);
      await b.click('button[role="switch"]', label);
      await b.until(has(`${label}: desactivado.`), 6000, "saved off");
      const prefs = JSON.parse(await b.evaluate(`fetch("/api/notifications/preferences").then((r) => r.text())`));
      const row = prefs.preferences.find((p) => p.label === label);
      if (row.enabled) throw new Error(`${label} is still on`);
      if (!(await b.evaluate(`[...document.querySelectorAll('button[role="switch"]')].some((s) => s.disabled)`))) throw new Error("no locked switch");
      await noSideways();
      return label;
    }],
    ["keyboard: Tab reaches the side list with a visible ring", async () => {
      await b.evaluate(`document.activeElement?.blur()`);
      await b.evaluate(`window.scrollTo(0, 0)`);
      let found = "";
      for (let i = 0; i < 40 && !found; i++) {
        await b.key("Tab");
        found = await b.evaluate(`(() => { const a = document.activeElement; return a && a.closest('nav[aria-label="Cuenta"]') ? a.textContent.trim() : ""; })()`);
      }
      if (!found) throw new Error("never reached the side list");
      await b.shot("16-focus");
      return found;
    }],
    ["delete the account with the typed word", async () => {
      await b.goto(`${base}/settings#delete`);
      await b.until(`!!document.querySelector("section#delete input")`, 10000, "delete form");
      const btn = `[...document.querySelectorAll("section#delete button")].find((e) => e.textContent.includes("Eliminar mi cuenta"))`;
      if (!(await b.evaluate(`${btn}.disabled`))) throw new Error("delete is not locked before typing");
      await fill('section#delete input[autocomplete="off"]', "DELETE");
      await fill('section#delete input[type="password"]', `${password}-2`);
      await b.sleep(150);
      await b.shot("17-delete-ready");
      await b.click("section#delete button", "Eliminar mi cuenta");
      await b.until(`location.pathname === "/"`, 10000, "home page");
      const me = JSON.parse(await b.evaluate(`fetch("/api/auth/me").then((r) => r.text())`));
      if (me.user) throw new Error("still signed in");
    }],
  ]);
} finally {
  await b.close();
}
process.exit(ok ? 0 : 1);
