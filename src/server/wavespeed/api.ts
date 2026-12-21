import "server-only";

import { isWaveSpeedEndpoint, catalogEndpoint } from "@/registry";
import { ownedAsset, readAsset } from "../assets";
import { keyOf } from "../providers/keys";
import { remember, scrub } from "../scrub";
import { safeRequest } from "../safe-http";
import { testBase } from "../test-base";
import { assertPublic, readCapped, tidy, TregUnreachable, type TregReply, type TregTask } from "../treg";

/**
 * A member's own WaveSpeed key, used directly (there is no gateway route for these models).
 * Endpoints, fields and error codes are in the docs listed at the top of `registry/wavespeed.ts`.
 *
 * Rules this file keeps:
 *  - Only https://api.wavespeed.ai gets the key, in the `Authorization` header. A test-only override
 *    exists, and it works only with PARALLAX_ALLOW_TEST_GOOGLE=1 and a loopback address.
 *  - Files are handed over through WaveSpeed's own upload (ticket, then PUT to the URL it names, with
 *    no key). A member's picture never gets a public link of ours.
 *  - Result files live on other hosts. They are downloaded without the key, over https only, to a
 *    public address, with size and time caps. WaveSpeed keeps them about 7 days, so the worker saves
 *    them in Parallax's own storage the moment the job finishes.
 *  - A failure says it was WaveSpeed's, and why. It never switches to another provider.
 */

const HOST = "https://api.wavespeed.ai";
const MB = 1_000_000;
/**
 * Size and time limits. 4K and long videos are far bigger than the 1080p clips these were first set for:
 *  - a result file may be up to 1,000 MB (was 400) and has 15 minutes to arrive (was 5);
 *  - a reference image or audio file may be up to 30 MB, a video to improve up to 300 MB (was 30 for everything), with 10 minutes to upload.
 */
export const RESULT_LIMIT = 1000 * MB;
const REFERENCE_LIMIT: Record<string, number> = { image: 30 * MB, audio: 30 * MB, video: 300 * MB };
const ID = /^[A-Za-z0-9_-]{1,100}$/;

class Refused extends Error {}

function overrideBase(): string | null {
  const raw = testBase("PARALLAX_WAVESPEED_BASE_URL");
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Refused("La dirección de WaveSpeed configurada no es válida.");
  }
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) throw new Refused("La dirección de WaveSpeed configurada no está permitida.");
  return url.origin;
}
const base = () => overrideBase() ?? HOST;
const testing = () => overrideBase() !== null;
const loopback = (u: URL) => ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname);

interface Answer {
  status: number;
  json: unknown;
}
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

async function call(key: string, method: "GET" | "POST", path: string, body?: unknown, timeoutMs = 60_000): Promise<Answer> {
  remember(key);
  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, Accept: "application/json" };
  const init: RequestInit = { method, headers, redirect: "error", signal: AbortSignal.timeout(timeoutMs) };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(base() + path, init);
  } catch (err) {
    if (err instanceof Refused) throw err;
    throw new TregUnreachable("wavespeed network error");
  }
  const raw = await readCapped(res, 4 * MB);
  let json: unknown;
  try {
    // Whatever WaveSpeed says, the key in use never survives in it.
    json = raw.length ? JSON.parse(scrub(raw.toString("utf8"), [key])) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json };
}

/* --------------------------------- failures -------------------------------- */

export interface Failure {
  code: string;
  message: string;
  retry: boolean;
}

/** The text WaveSpeed gave, safe to show, or "". */
function said(json: unknown): string {
  const o = obj(json);
  const d = obj(o.data);
  const text = [o.message, o.error, d.error].find((v) => typeof v === "string" && v && !/^success$/i.test(v as string));
  return typeof text === "string" ? tidy(scrub(text), 160) : "";
}

export function failureFrom(status: number, json: unknown): Failure {
  const o = obj(json);
  const d = obj(o.data);
  const code = Number(o.code ?? d.code ?? 0);
  const why = said(json);
  if (status === 401) return { code: "wavespeed_invalid_key", message: "WaveSpeed no reconoce tu clave. Revisala o pegá una nueva en Configuración › Claves de IA.", retry: false };
  if (status === 403) return { code: "wavespeed_forbidden", message: "WaveSpeed no dejó usar tu clave: revisá que la cuenta esté en orden y que la clave no tenga restringidas las direcciones IP.", retry: false };
  if (status === 402 || code === 1407) return { code: "wavespeed_no_balance", message: "A tu cuenta de WaveSpeed le falta saldo. Cargalo en WaveSpeed y probá de nuevo.", retry: false };
  if (code === 1200) return { code: "wavespeed_moderation", message: "WaveSpeed rechazó este contenido por sus reglas de moderación. Probá reformularlo.", retry: false };
  if (code === 1402) return { code: "wavespeed_media", message: "WaveSpeed no pudo leer una de las imágenes. Probá subirla de nuevo.", retry: false };
  // 429 and 503 are refusals before anything was accepted. Any other server-side error may have run, and been charged.
  if (status === 408 || status === 500 || status === 502 || status === 504 || code === 5000 || code === 5004) {
    return { code: "wavespeed_unknown_outcome", message: "WaveSpeed respondió con un error y no sabemos si llegó a hacer la generación. No se reintentó para no cobrarte dos veces: revisá tu historial en WaveSpeed antes de probar de nuevo.", retry: false };
  }
  if (status === 429) return { code: "wavespeed_rate_limited", message: "WaveSpeed está limitando los pedidos de tu cuenta (las cuentas nuevas admiten pocos a la vez). Se reintenta solo.", retry: true };
  if (code === 5003 || status === 503) return { code: "wavespeed_unavailable", message: "WaveSpeed no está disponible ahora. Probá de nuevo en un rato.", retry: true };
  if (status === 404) return { code: "wavespeed_model_unavailable", message: "Este modelo no está disponible en WaveSpeed ahora.", retry: false };
  if (status === 400 || code === 1400 || code === 1401) return { code: "wavespeed_bad_request", message: `WaveSpeed rechazó este pedido${why ? `: ${why}` : ""}. Probá con otros ajustes.`, retry: false };
  return { code: "wavespeed_error", message: `WaveSpeed no pudo completar esta generación${why ? `: ${why}` : ""}. Probá de nuevo.`, retry: false };
}

const replyOf = (p: Partial<TregReply> & Pick<TregReply, "status" | "ok">): TregReply => ({ callId: null, costMicro: null, isAsync: false, tregError: false, contentType: "application/json", json: undefined, bytes: null, ...p });
const failed = (status: number, f: Failure): TregReply => replyOf({ status, ok: false, providerFailure: f });

/* ---------------------------------- the call --------------------------------- */

export async function wavespeedCall(endpointId: string, userId: string, opts: { body?: unknown }): Promise<TregReply | null> {
  if (!isWaveSpeedEndpoint(endpointId)) return null;
  const path = catalogEndpoint(endpointId)?.path;
  const held = keyOf(userId, "wavespeed");
  if (!path) return failed(404, { code: "wavespeed_model_unavailable", message: "Este modelo no está disponible en WaveSpeed ahora.", retry: false });
  if (held.state === "unreadable") {
    return failed(400, { code: "wavespeed_key_unreadable", message: "No pudimos abrir tu clave de WaveSpeed guardada. Volvé a pegarla en Configuración › Claves de IA.", retry: false });
  }
  if (held.state !== "ready") {
    return failed(400, { code: "wavespeed_no_key", message: "Para este modelo hace falta tu clave de WaveSpeed. Guardala en Configuración › Claves de IA.", retry: false });
  }
  try {
    const body = await withUploads(held.key, userId, opts.body ?? {});
    const a = await call(held.key, "POST", path, body, 120_000);
    const data = obj(obj(a.json).data);
    if (a.status < 200 || a.status >= 300 || (obj(a.json).code !== undefined && Number(obj(a.json).code) !== 200)) {
      return failed(a.status, failureFrom(a.status, a.json));
    }
    const id = typeof data.id === "string" && ID.test(data.id) ? data.id : null;
    if (!id) return failed(200, { code: "wavespeed_error", message: "WaveSpeed no devolvió un número de seguimiento. Revisá tu historial en WaveSpeed antes de reintentar.", retry: false });
    // The prediction id is the whole job from here on: the worker saves it before polling, so a restart polls it and never starts a second one.
    return replyOf({ status: 200, ok: true, isAsync: true, callId: `wsp:${id}` });
  } catch (err) {
    if (err instanceof Refused) return failed(400, { code: "wavespeed_refused", message: err.message, retry: false });
    throw err;
  }
}

/* --------------------------------- uploads --------------------------------- */

const PLACEHOLDER = /(?<![-\w])asset:(ast_[A-Za-z0-9]{16})/g;

/** Each `asset:<id>` in the body becomes the address WaveSpeed gives for that file after it has been uploaded to WaveSpeed. */
async function withUploads(key: string, userId: string, body: unknown): Promise<unknown> {
  const text = JSON.stringify(body);
  const ids = new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]));
  if (ids.size === 0) return body;
  const urls = new Map<string, string>();
  for (const id of ids) {
    const row = ownedAsset(userId, id); // refuses anything the member does not own
    const most = REFERENCE_LIMIT[row.kind] ?? 30 * MB;
    if (row.bytes > most) throw new Refused(`Ese archivo de referencia es demasiado grande. Usá uno de menos de ${Math.round(most / MB)} MB.`);
    urls.set(id, await upload(key, await readAsset(row), row.mime, `${id}.${row.mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin"}`));
  }
  return JSON.parse(text.replace(PLACEHOLDER, (_all, id: string) => JSON.stringify(urls.get(id)!).slice(1, -1)));
}

async function upload(key: string, bytes: Buffer, mime: string, filename: string): Promise<string> {
  const a = await call(key, "POST", "/api/v3/media/uploads", { filename, size: bytes.length, content_type: mime }, 30_000);
  const data = obj(obj(a.json).data);
  const ticket = obj(data.upload);
  const download = typeof data.download_url === "string" ? data.download_url : "";
  if (a.status < 200 || a.status >= 300 || typeof ticket.url !== "string" || !/^https?:\/\//.test(download)) {
    throw new TregUnreachable(`wavespeed upload ${a.status}`, a.status);
  }
  const target = new URL(ticket.url);
  const local = testing() && loopback(target);
  if (!local && target.protocol !== "https:") throw new TregUnreachable("refused upload address");
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj(ticket.headers))) if (typeof v === "string" && /^[A-Za-z0-9-]{1,64}$/.test(k) && !/^(authorization|host|content-length)$/i.test(k)) headers[k] = v;
  headers["Content-Type"] ??= mime;
  // The upload address is WaveSpeed's storage, not their API: it never receives the key, and the socket refuses private addresses.
  let answer;
  try {
    answer = await safeRequest(target, { method: String(ticket.method ?? "PUT").toUpperCase() === "POST" ? "POST" : "PUT", headers, body: bytes, maxBytes: MB, timeoutMs: 600_000, loopback: local });
  } catch {
    throw new TregUnreachable("wavespeed upload network error");
  }
  if (answer.status < 200 || answer.status >= 300) throw new TregUnreachable(`wavespeed upload put ${answer.status}`, answer.status);
  return download;
}

/* ----------------------------- polling and files ----------------------------- */

const taskOf = (callId: string, extra: Partial<TregTask>): TregTask => ({
  call_id: callId, endpoint_id: "wavespeed", task_id: null, state: null, status: null, response: null, result: null, result_url: null, fetch_command: null, retry_after: null, error: null, ...extra,
});

export async function wavespeedPoll(callId: string, userId: string): Promise<TregTask> {
  const id = callId.slice("wsp:".length);
  if (!ID.test(id)) return taskOf(callId, { state: "failed", error: "No pudimos seguir esta generación en WaveSpeed." });
  const held = keyOf(userId, "wavespeed");
  if (held.state !== "ready") return taskOf(callId, { state: "failed", error: "Ya no hay una clave de WaveSpeed guardada para terminar esta generación." });
  let a: Answer;
  try {
    a = await call(held.key, "GET", `/api/v3/predictions/${id}/result`, undefined, 30_000);
  } catch (err) {
    if (err instanceof Refused) return taskOf(callId, { state: "failed", error: err.message });
    throw err;
  }
  if (a.status === 404) throw new TregUnreachable("wavespeed prediction not found", 404);
  if (a.status === 429 || a.status >= 500) throw new TregUnreachable(`wavespeed result ${a.status}`, a.status);
  if (a.status < 200 || a.status >= 300) return taskOf(callId, { state: "failed", error: failureFrom(a.status, a.json).message });
  const data = obj(obj(a.json).data ?? a.json);
  const status = String(data.status ?? "").toLowerCase();
  if (["failed", "cancelled", "timeout", "deleted"].includes(status)) {
    const f = failureFrom(200, { code: data.code, data });
    return taskOf(callId, { state: "failed", error: f.code === "wavespeed_error" && status === "timeout" ? "WaveSpeed tardó demasiado y cortó la generación." : f.message });
  }
  if (status !== "completed") return taskOf(callId, { state: "running", retry_after: 5 });
  const listed = Array.isArray(data.outputs) ? data.outputs : [];
  // A result is the media file. Anything else WaveSpeed sends with it (a JSON file, a structured output, a
  // timestamps field) is kept apart, so a model that returns character timings hands them on with the audio.
  // An output is a link, or an object that carries the file in a field (ElevenLabs with timings sends
  // { audio, alignment, normalized_alignment }); the object itself still goes on to the timing data below.
  const linkOf = (o: unknown): string | null => {
    if (typeof o === "string") return /^https?:\/\//.test(o) ? o : null;
    if (!o || typeof o !== "object") return null;
    for (const k of ["audio", "url", "video", "image", "file"]) {
      const v = (o as Record<string, unknown>)[k];
      if (typeof v === "string" && /^https?:\/\//.test(v)) return v;
    }
    return null;
  };
  const links = listed.map(linkOf).filter((l): l is string => l !== null);
  const sidecar = links.filter((l) => /\.json(?:$|[?#])/i.test(l));
  const files = links.filter((l) => !sidecar.includes(l));
  if (files.length === 0) return taskOf(callId, { state: "failed", error: "WaveSpeed terminó, pero no devolvió ningún archivo." });
  const extras = await extrasOf(data, listed, sidecar);
  return taskOf(callId, { state: "succeeded", result: await download(files[0]), ...(extras ? { extras } : {}) });
}

const TIMING_KEY = /timestamp|timing|alignment/i;
const MAX_EXTRAS = 400_000;

/**
 * The timing data of a result, as `{ timestamps, words }`, or null when there is none. `timestamps` is what WaveSpeed
 * sent, unchanged; `words` is the same read word by word when it has ElevenLabs' character alignment
 * (`characters` with `character_start_times_seconds` and `character_end_times_seconds`).
 */
async function extrasOf(data: Record<string, unknown>, listed: unknown[], sidecar: string[]): Promise<Record<string, unknown> | null> {
  const found: unknown[] = [];
  for (const [k, v] of Object.entries(data)) if (TIMING_KEY.test(k) && v != null) found.push(v);
  for (const o of listed) {
    if (o && typeof o === "object") found.push(o);
    else if (typeof o === "string" && !/^https?:\/\//.test(o) && /^\s*[[{]/.test(o)) {
      try {
        found.push(JSON.parse(o));
      } catch {
        /* plain text output, not timing data */
      }
    }
  }
  for (const link of sidecar.slice(0, 3)) {
    try {
      found.push(JSON.parse((await download(link)).toString("utf8")));
    } catch {
      /* a side file we cannot read does not fail the audio */
    }
  }
  if (found.length === 0) return null;
  const timestamps = found.length === 1 ? found[0] : found;
  const out: Record<string, unknown> = {};
  if (JSON.stringify(timestamps).length <= MAX_EXTRAS) out.timestamps = timestamps;
  const words = wordsOf(found);
  if (words.length) out.words = words;
  return Object.keys(out).length ? out : null;
}

const numbers = (v: unknown): number[] | null => (Array.isArray(v) && v.every((n) => typeof n === "number" && Number.isFinite(n)) ? (v as number[]) : null);

/** Finds an ElevenLabs alignment anywhere in the value and joins its characters into `{ word, start, end }`. */
export function wordsOf(value: unknown, depth = 0): Array<{ word: string; start: number; end: number }> {
  if (!value || typeof value !== "object" || depth > 6) return [];
  if (Array.isArray(value)) return value.flatMap((v) => wordsOf(v, depth + 1));
  const o = value as Record<string, unknown>;
  // ElevenLabs sends the same timings twice (alignment and normalized_alignment): read one, never both.
  if (o.alignment && typeof o.alignment === "object") return wordsOf(o.alignment, depth + 1);
  if (o.normalized_alignment && typeof o.normalized_alignment === "object") return wordsOf(o.normalized_alignment, depth + 1);
  const chars = Array.isArray(o.characters) && o.characters.every((c) => typeof c === "string") ? (o.characters as string[]) : null;
  const starts = numbers(o.character_start_times_seconds ?? o.character_start_times);
  const ends = numbers(o.character_end_times_seconds ?? o.character_end_times);
  if (chars && starts && ends && starts.length === chars.length && ends.length === chars.length) {
    const words: Array<{ word: string; start: number; end: number }> = [];
    let cur: { word: string; start: number; end: number } | null = null;
    chars.forEach((c, i) => {
      if (/\s/.test(c)) {
        cur = null;
        return;
      }
      if (!cur) words.push((cur = { word: "", start: starts[i], end: ends[i] }));
      cur.word += c;
      cur.end = ends[i];
    });
    return words;
  }
  return Object.values(o).flatMap((v) => wordsOf(v, depth + 1));
}

/** Result files come from other hosts. No key goes along, only https (or a loopback address while testing), and only public addresses. */
async function download(link: string): Promise<Buffer> {
  let url = new URL(link);
  for (let hop = 0; hop < 4; hop++) {
    const local = testing() && loopback(url);
    if (!local) {
      if (url.protocol !== "https:") throw new TregUnreachable("refused result address");
      await assertPublic(url);
    }
    let answer;
    try {
      answer = await safeRequest(url, { maxBytes: RESULT_LIMIT, timeoutMs: 900_000, loopback: local });
    } catch {
      throw new TregUnreachable("wavespeed download network error");
    }
    if (answer.status >= 300 && answer.status < 400) {
      if (!answer.location) break;
      url = new URL(answer.location, url);
      continue;
    }
    if (answer.status < 200 || answer.status >= 300) throw new TregUnreachable(`wavespeed download ${answer.status}`, answer.status);
    return answer.body;
  }
  throw new TregUnreachable("wavespeed download redirected too often");
}

/* ------------------------------- the test button ----------------------------- */

/** Free: reads the account balance. It is money in the member's WaveSpeed account, not Parallax credits. */
export async function testWaveSpeedKey(key: string): Promise<{ ok: boolean; message: string }> {
  let a: Answer;
  try {
    a = await call(key, "GET", "/api/v3/balance", undefined, 20_000);
  } catch (err) {
    if (err instanceof Refused) return { ok: false, message: err.message };
    return { ok: false, message: "No pudimos hablar con WaveSpeed ahora. Probá de nuevo en un rato." };
  }
  if (a.status >= 200 && a.status < 300) {
    const balance = Number(obj(obj(a.json).data).balance);
    if (Number.isFinite(balance)) {
      return { ok: true, message: `WaveSpeed aceptó la clave. Saldo en tu cuenta de WaveSpeed: US$ ${balance.toFixed(2)} (es dinero de tu cuenta en WaveSpeed, no créditos de Parallax).` };
    }
    return { ok: true, message: "WaveSpeed aceptó la clave, pero no informó el saldo." };
  }
  return { ok: false, message: failureFrom(a.status, a.json).message };
}
