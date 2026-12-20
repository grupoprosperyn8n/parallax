import "server-only";

import { assertPublic, readCapped, TregUnreachable, type TregReply, type TregTask } from "../treg";
import { remember, scrub } from "../scrub";
import { safeRequest } from "../safe-http";
import { testBase } from "../test-base";
import { OMNI_MODEL, VEO_RETIRED_NOTE, isOmniEndpoint, isWaveSpeedEndpoint } from "@/registry";
import { keyOf } from "../providers/keys";
const googleKeyOf = (userId: string) => keyOf(userId, "google");

/**
 * A member's own Google key, used directly instead of the gateway.
 *
 * Docs used (read 2026-12-20):
 *   https://ai.google.dev/gemini-api/docs/image-generation   (generateContent, image models; ai.google.dev now redirects to aistudio.google.com/docs)
 *   https://ai.google.dev/gemini-api/docs/omni               (gemini-omni-1.2-flash, Interactions API, delivery "uri")
 *   https://ai.google.dev/gemini-api/docs/deprecations       (Veo 3.1 preview models shut down 2026-10-22; replacement gemini-omni-1.2-flash)
 *   https://ai.google.dev/gemini-api/docs/api-errors         (error table and body)
 *   https://ai.google.dev/api/models                         (models.list)
 *
 * Rules this file keeps:
 *  - Only https://generativelanguage.googleapis.com is called. A test-only override exists, and it
 *    works only with PARALLAX_ALLOW_TEST_GOOGLE=1 and a loopback address.
 *  - The key travels in the `x-goog-api-key` header, never in a URL, and API calls follow no redirects.
 *  - The video download may be redirected by Google. The key is sent only to the Google origin;
 *    any other host gets none.
 *  - A failure is shown to the member as such. It never falls back to the gateway.
 */

const HOST = "https://generativelanguage.googleapis.com";
const MB = 1_000_000;

/** What a Google call went wrong with. `message` is written for the member. */
export class GoogleRefused extends Error {}

function overrideBase(): string | null {
  const raw = testBase("PARALLAX_GOOGLE_BASE_URL");
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new GoogleRefused("La dirección de Google configurada no es válida.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!["127.0.0.1", "localhost", "::1"].includes(host) || (url.protocol !== "http:" && url.protocol !== "https:")) {
    throw new GoogleRefused("La dirección de Google configurada no está permitida.");
  }
  return url.origin;
}

export const googleBase = () => overrideBase() ?? HOST;
const testing = () => overrideBase() !== null;

/* --------------------------------- plumbing -------------------------------- */

interface Answer {
  status: number;
  json: unknown;
  raw: Buffer;
}

async function call(key: string, method: "GET" | "POST", path: string, opts: { body?: unknown; timeoutMs: number; maxBytes: number }): Promise<Answer> {
  remember(key);
  const headers: Record<string, string> = { "x-goog-api-key": key, Accept: "application/json" };
  const init: RequestInit = { method, headers, redirect: "error", signal: AbortSignal.timeout(opts.timeoutMs) };
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(googleBase() + path, init);
  } catch (err) {
    if (err instanceof GoogleRefused) throw err;
    const name = err instanceof Error ? err.name : "";
    throw new TregUnreachable(name === "TimeoutError" || name === "AbortError" ? "google timed out" : "google network error");
  }
  const raw = await readCapped(res, opts.maxBytes);
  let json: unknown;
  try {
    // Whatever Google says, the key in use never survives in it.
    json = raw.length ? JSON.parse(scrub(raw.toString("utf8"), [key])) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json, raw };
}

export interface Failure {
  code: string;
  message: string;
  /** Nothing ran on Google's side: the same call can be sent again. */
  retry: boolean;
}

const asObject = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Turns Google's error into a sentence for the member. */
export function failureFrom(status: number, json: unknown): Failure {
  const err = asObject(asObject(json).error);
  const text = scrub(`${String(err.status ?? "")} ${String(err.message ?? "")} ${JSON.stringify(err.details ?? "")}`);
  const invalid = /API_KEY_INVALID|API key not valid|API key expired|key not found/i.test(text);
  const billing = /billing|free tier|FAILED_PRECONDITION|prepayment|credits are depleted/i.test(text);
  if (invalid) return { code: "google_invalid_key", message: "Google no reconoce tu clave. Revisala o pegá una nueva en Configuración › Claves de IA.", retry: false };
  if (status === 429 && !billing) {
    return { code: "google_quota", message: "Google dice que llegaste al límite de cuota de tu clave, o que tu proyecto no tiene facturación activa para este modelo. Revisá tu cuota y tu facturación en Google AI Studio.", retry: false };
  }
  if (status === 402 || billing) {
    return { code: "google_billing", message: "Tu proyecto de Google necesita facturación activa (o saldo) para esto. Activala en Google AI Studio y probá de nuevo.", retry: false };
  }
  if (status === 401 || status === 403) {
    return { code: "google_forbidden", message: "Google no dejó usar tu clave para esto: falta un permiso o la facturación del proyecto. Revisá tu proyecto en Google AI Studio.", retry: false };
  }
  if (status === 404) return { code: "google_model_unavailable", message: "Este modelo no está disponible para tu clave de Google.", retry: false };
  if (status === 400) return { code: "google_bad_request", message: "Google rechazó este pedido. Probá con otros ajustes.", retry: false };
  // Only a 503 proves nothing ran. Any other server-side error may have run, and may have been charged.
  if (status === 503) return { code: "google_unavailable", message: "Google no responde ahora. Probá de nuevo en un rato.", retry: true };
  if (status === 408 || status === 500 || status === 502 || status === 504) {
    return { code: "google_unknown_outcome", message: "Google respondió con un error y no sabemos si llegó a hacer la generación. No se reintentó para no cobrarte dos veces: revisá tu cuenta de Google antes de probar de nuevo.", retry: false };
  }
  return { code: "google_error", message: "Google no pudo completar esta generación. Probá de nuevo.", retry: false };
}

function replyOf(partial: Partial<TregReply> & Pick<TregReply, "status" | "ok">): TregReply {
  return { callId: null, costMicro: null, isAsync: false, tregError: false, contentType: "application/json", json: undefined, bytes: null, ...partial };
}

const failed = (status: number, f: Failure): TregReply => replyOf({ status, ok: false, providerFailure: f });
const refused = (code: string, message: string): TregReply => failed(400, { code, message, retry: false });

/* ----------------------------- which jobs go here ---------------------------- */

/** The Veo 3.1 entries. Google retired Veo 3.1 from the Gemini API, so a member with a Google key is told so and nothing is sent. */
const VEO_RETIRED = new Set(["openrouter.x.google-veo-3-1", "openrouter.x.google-veo-3-1-fast", "openrouter.x.google-veo-3-1-lite"]);
const OMNI = OMNI_MODEL;

const isImage = (endpointId: string) => endpointId.startsWith("google-ai.image-gen.");
export const isGoogleEndpoint = (endpointId: string) => isImage(endpointId) || isOmniEndpoint(endpointId) || VEO_RETIRED.has(endpointId);

/** True when this member's job at this endpoint goes to Google (they have a key, readable or not). */
export function usesOwnKey(userId: string, endpointId: string): boolean {
  return isGoogleEndpoint(endpointId) && googleKeyOf(userId).state !== "none";
}

/** The provider whose own key pays for this job, or null when it goes through the gateway. */
export function ownKeyProvider(userId: string, endpointId: string): "google" | "wavespeed" | null {
  if (isWaveSpeedEndpoint(endpointId)) return "wavespeed";
  return usesOwnKey(userId, endpointId) ? "google" : null;
}

/** Runs of a provider that cannot be replayed: sending twice could start, and charge, twice. */
export const neverReplay = (userId: string, endpointId: string) => usesOwnKey(userId, endpointId) || isWaveSpeedEndpoint(endpointId);

/** `asset:<id>` becomes `asset-b64:<id>`, so a member's picture goes to Google as bytes, not through the gateway's public links. */
export function inlineAssetRefs<T>(body: T): T {
  return JSON.parse(JSON.stringify(body).replace(/(?<![-\w])asset:(ast_[A-Za-z0-9]{16})/g, "asset-b64:$1")) as T;
}

/* ---------------------------------- the call --------------------------------- */

export async function googleCall(endpointId: string, userId: string, opts: { body?: unknown; query?: Record<string, string | number | boolean | undefined>; ownKeyOnly?: boolean }): Promise<TregReply | null> {
  if (!isGoogleEndpoint(endpointId)) return null;
  const held = googleKeyOf(userId);
  // Accepted on the member's own key, outside the shared budget: it never falls back to the gateway.
  if (held.state === "none") return opts.ownKeyOnly ? refused("own_key_missing", "Quitaste tu clave de Google antes de que empezara esta generación. No se envió nada.") : null;
  if (held.state === "unreadable") {
    return refused("google_key_unreadable", "No pudimos abrir tu clave de Google guardada. Volvé a pegarla en Configuración › Claves de IA.");
  }
  if (VEO_RETIRED.has(endpointId)) return refused("google_model_retired", VEO_RETIRED_NOTE);
  try {
    return isImage(endpointId) ? await image(held.key, opts) : await video(held.key, opts.body);
  } catch (err) {
    if (err instanceof GoogleRefused) return refused("google_refused", err.message);
    throw err;
  }
}

function sniffImage(b64: string): string | null {
  const head = Buffer.from(b64.slice(0, 24), "base64");
  if (head[0] === 0x89 && head.subarray(1, 4).toString("latin1") === "PNG") return "image/png";
  if (head[0] === 0xff && head[1] === 0xd8) return "image/jpeg";
  if (head.subarray(0, 4).toString("latin1") === "RIFF") return "image/webp";
  return null;
}

/** Reference pictures arrive as base64 (see `inlineAssetRefs`). Google takes them as `inlineData`. */
function withInlineData(body: unknown): unknown {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== "object") return v;
    const o = v as Record<string, unknown>;
    const file = asObject(o.fileData);
    if (typeof file.fileUri === "string") {
      if (/^https?:/i.test(file.fileUri)) throw new GoogleRefused("Con tu clave de Google las imágenes de referencia tienen que venir de tu biblioteca.");
      return { inlineData: { mimeType: String(file.mimeType ?? sniffImage(file.fileUri) ?? "image/png"), data: file.fileUri } };
    }
    return Object.fromEntries(Object.entries(o).map(([k, inner]) => [k, walk(inner)]));
  };
  return walk(body);
}

/** Pictures go to Google inside the request. Keep the total small enough to send safely. */
const MAX_INLINE_BYTES = 18 * MB;
const TOO_BIG = "Las imágenes de referencia suman más de 18 MB, que es lo máximo que mandamos con tu clave de Google. Usá imágenes más livianas.";

function inlineBytes(v: unknown): number {
  if (Array.isArray(v)) return v.reduce((n: number, x) => n + inlineBytes(x), 0);
  if (!v || typeof v !== "object") return 0;
  const o = v as Record<string, unknown>;
  const own = typeof asObject(o.inlineData).data === "string" ? Math.floor((String(asObject(o.inlineData).data).length * 3) / 4) : 0;
  return own + Object.values(o).reduce((n: number, x) => n + inlineBytes(x), 0);
}

async function image(key: string, opts: { body?: unknown; query?: Record<string, string | number | boolean | undefined> }): Promise<TregReply> {
  const model = String(opts.query?.model ?? "");
  if (!/^[a-z0-9][a-z0-9._-]{1,80}$/.test(model)) return refused("google_bad_request", "Este modelo no está disponible para tu clave de Google.");
  const body = withInlineData(opts.body);
  if (inlineBytes(body) > MAX_INLINE_BYTES) return refused("google_too_big", TOO_BIG);
  const a = await call(key, "POST", `/v1beta/models/${model}:generateContent`, { body, timeoutMs: 180_000, maxBytes: 64 * MB });
  if (a.status < 200 || a.status >= 300) return failed(a.status, failureFrom(a.status, a.json));
  return replyOf({ status: a.status, ok: true, json: a.json });
}

/* ---------------------------------- video ----------------------------------- */

const RESOLUTIONS = new Set(["360p", "720p", "1080p", "4k"]);
const FILE_ID = /^[A-Za-z0-9_-]{1,80}$/;

function findVideo(v: unknown, depth = 0): { uri?: string; data?: string } | null {
  if (!v || typeof v !== "object" || depth > 8) return null;
  const o = v as Record<string, unknown>;
  if (o.type === "video" && (typeof o.uri === "string" || typeof o.data === "string")) return { uri: typeof o.uri === "string" ? o.uri : undefined, data: typeof o.data === "string" ? o.data : undefined };
  for (const inner of Object.values(o)) {
    const found = findVideo(inner, depth + 1);
    if (found) return found;
  }
  return null;
}

async function video(key: string, rawBody: unknown): Promise<TregReply> {
  const b = asObject(rawBody);
  const prompt = typeof b.prompt === "string" ? b.prompt : "";
  if (!prompt) return refused("google_bad_request", "Escribí un prompt primero.");

  const seconds = Number(b.duration);
  if (!Number.isInteger(seconds) || seconds < 3 || seconds > 15) return refused("google_unsupported_control", "Gemini Omni Flash hace videos de 3 a 15 segundos.");
  const resolution = String(b.resolution ?? "720p").toLowerCase();
  if (!RESOLUTIONS.has(resolution)) return refused("google_unsupported_control", "Esa resolución no está disponible con tu clave de Google. Elegí 720p, 1080p o 4K.");
  const aspect = String(b.aspect_ratio ?? "16:9");
  if (aspect !== "16:9" && aspect !== "9:16") return refused("google_unsupported_control", "Con tu clave de Google el video puede ser 16:9 o 9:16.");
  if (b.generate_audio === false) return refused("google_unsupported_control", "Gemini Omni Flash siempre genera el sonido del video. Dejá activada la opción Sonido.");

  const frames = Array.isArray(b.frame_images) ? b.frame_images.map(asObject) : [];
  if (frames.some((f) => f.frame_type === "last_frame")) return refused("google_unsupported_control", "Con tu clave de Google no se puede fijar el fotograma final. Usá sólo el inicial.");
  let input: unknown = prompt;
  const first = frames.find((f) => f.frame_type === "first_frame");
  if (first) {
    const data = String(asObject(first.image_url).url ?? "");
    const mime = /^https?:/i.test(data) ? null : sniffImage(data);
    if (!mime) return refused("google_unsupported_control", "El fotograma inicial tiene que ser una imagen PNG, JPG o WebP de tu biblioteca.");
    if (Math.floor((data.length * 3) / 4) > MAX_INLINE_BYTES) return refused("google_too_big", TOO_BIG);
    input = [{ type: "image", data, mime_type: mime }, { type: "text", text: prompt }];
  }

  const a = await call(key, "POST", "/v1beta/interactions", {
    body: { model: OMNI, input, response_format: { type: "video", aspect_ratio: aspect, resolution, duration: `${seconds}s`, delivery: "uri" } },
    timeoutMs: 600_000,
    maxBytes: 64 * MB,
  });
  if (a.status < 200 || a.status >= 300) return failed(a.status, failureFrom(a.status, a.json));
  const found = findVideo(a.json);
  const id = found?.uri ? /(?:^|\/)files\/([A-Za-z0-9_-]{1,80})/.exec(found.uri)?.[1] : undefined;
  if (!id) {
    const blocked = JSON.stringify(a.json ?? "").match(/SAFETY|BLOCK|PROHIBITED/i);
    return failed(200, {
      code: blocked ? "google_safety" : "google_empty",
      message: blocked ? "Google rechazó este prompt por sus reglas de seguridad. Probá reformularlo." : "Google no devolvió un video para esta generación. Probá de nuevo.",
      retry: false,
    });
  }
  // The file reference is the whole job from here on: the worker saves it before polling, so a restart polls it again and never starts a second video.
  return replyOf({ status: 200, ok: true, isAsync: true, callId: `gfile:${id}` });
}

/* ----------------------------- polling and download -------------------------- */

const taskOf = (callId: string, extra: Partial<TregTask>): TregTask => ({
  call_id: callId, endpoint_id: "google", task_id: null, state: null, status: null, response: null, result: null, result_url: null, fetch_command: null, retry_after: null, error: null, ...extra,
});

export async function googlePoll(callId: string, userId: string): Promise<TregTask> {
  const id = callId.slice("gfile:".length);
  if (!FILE_ID.test(id)) return taskOf(callId, { state: "failed", error: "No pudimos seguir este video." });
  const held = googleKeyOf(userId);
  if (held.state !== "ready") return taskOf(callId, { state: "failed", error: "Ya no hay una clave de Google guardada para terminar este video." });
  const a = await call(held.key, "GET", `/v1beta/files/${id}`, { timeoutMs: 30_000, maxBytes: 2 * MB });
  if (a.status === 404) throw new TregUnreachable("google file not found", 404);
  if (a.status < 200 || a.status >= 300) {
    // Asking again how a video is doing is always safe, so server-side trouble just waits.
    if (a.status === 408 || a.status === 429 || a.status >= 500) throw new TregUnreachable(`google file ${a.status}`, a.status);
    return taskOf(callId, { state: "failed", error: failureFrom(a.status, a.json).message });
  }
  const state = String(asObject(a.json).state ?? "").toUpperCase();
  if (state === "FAILED") return taskOf(callId, { state: "failed", error: "Google no pudo terminar este video. Probá de nuevo." });
  if (state !== "ACTIVE") return taskOf(callId, { state: "running", retry_after: 5 });
  return taskOf(callId, { state: "succeeded", result: await downloadFile(held.key, id) });
}

const loopback = (url: URL) => ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);

/** Google may answer the download with a redirect to its storage. The key goes only to the Google origin. */
async function downloadFile(key: string, id: string): Promise<Buffer> {
  const origin = new URL(googleBase()).origin;
  let url = new URL(`${origin}/v1beta/files/${id}:download?alt=media`);
  for (let hop = 0; hop < 4; hop++) {
    const own = url.origin === origin;
    if (!own && !(testing() && loopback(url))) {
      if (url.protocol !== "https:") throw new TregUnreachable("refused download address");
      await assertPublic(url);
    }
    let answer: { status: number; location: string | null; body: Buffer };
    try {
      if (own) {
        const res = await fetch(url, { headers: { "x-goog-api-key": key }, redirect: "manual", signal: AbortSignal.timeout(300_000) });
        answer = { status: res.status, location: res.headers.get("location"), body: res.status >= 200 && res.status < 300 ? await readCapped(res, 400 * MB) : Buffer.alloc(0) };
      } else {
        // Another host: no key, and the socket refuses private addresses at connect time.
        answer = await safeRequest(url, { maxBytes: 400 * MB, timeoutMs: 300_000, loopback: testing() && loopback(url) });
      }
    } catch {
      throw new TregUnreachable("google download network error");
    }
    if (answer.status >= 300 && answer.status < 400) {
      if (!answer.location) break;
      url = new URL(answer.location, url);
      continue;
    }
    if (answer.status < 200 || answer.status >= 300) throw new TregUnreachable(`google download ${answer.status}`, answer.status);
    return answer.body;
  }
  throw new TregUnreachable("google download redirected too often");
}

/* ------------------------------- the test button ----------------------------- */

export type KeyCheck = {
  ok: boolean;
  message: string;
};

/** The free, read-only check behind «Probar»: lists models. It proves the key is accepted, not that billing works. */
export async function testGoogleKey(key: string): Promise<KeyCheck> {
  const NOT_PROVED = "Esto no comprueba que la facturación esté activa: para hacer video tu proyecto de Google la necesita.";
  let a: Answer;
  try {
    a = await call(key, "GET", "/v1beta/models?pageSize=200", { timeoutMs: 20_000, maxBytes: 4 * MB });
  } catch (err) {
    if (err instanceof GoogleRefused) return { ok: false, message: err.message };
    return { ok: false, message: "No pudimos hablar con Google ahora. Probá de nuevo en un rato." };
  }
  if (a.status >= 200 && a.status < 300) {
    const names = ((asObject(a.json).models as unknown[]) ?? []).map((m) => String(asObject(m).name ?? ""));
    const mine = names.filter((n) => /gemini-3(\.1)?-(pro|flash|flash-lite)-image|gemini-omni/.test(n)).length;
    const seen = names.length === 0 ? "Google aceptó la clave pero no listó modelos." : `Google aceptó la clave y listó ${names.length} ${names.length === 1 ? "modelo" : "modelos"}${mine > 0 ? `, incluidos ${mine} de los que usa Parallax para imagen y video` : ""}.`;
    return { ok: true, message: `${seen} ${NOT_PROVED}` };
  }
  const f = failureFrom(a.status, a.json);
  return { ok: false, message: f.message };
}
