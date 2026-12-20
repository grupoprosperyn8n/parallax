import "server-only";

import { usdText } from "@/config/money";
import { all, get, run } from "../db";
import { badRequest } from "../errors";
import { remember } from "../scrub";
import { open, seal } from "../secrets";

/**
 * A member's own keys for AI providers. One mechanism for all of them: stored per member and
 * provider, encrypted with both in the seal, shown again only as the last 4 characters, gone with
 * the account (the row cascades from `users`).
 */

export const PROVIDERS = ["google", "wavespeed"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_NAMES: Record<Provider, string> = { google: "Google", wavespeed: "WaveSpeed" };

export const isProvider = (v: unknown): v is Provider => PROVIDERS.some((p) => p === v);

/** Providers issue more than one key shape, so only the form is checked: printable, no spaces, 20 to 200 characters. */
export function cleanKey(raw: unknown): string {
  const key = typeof raw === "string" ? raw.trim() : "";
  if (!/^[\x21-\x7e]{20,200}$/.test(key)) throw badRequest("Esa clave no tiene el formato esperado: entre 20 y 200 caracteres, sin espacios.");
  return key;
}

export function saveKey(userId: string, provider: Provider, raw: unknown): { last4: string } {
  const key = cleanKey(raw);
  const now = Date.now();
  run(
    `INSERT INTO member_provider_keys (user_id, provider, secret, last4, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, provider) DO UPDATE SET secret = excluded.secret, last4 = excluded.last4, updated_at = excluded.updated_at`,
    userId,
    provider,
    seal(userId, provider, key),
    key.slice(-4),
    now,
    now,
  );
  remember(key);
  return { last4: key.slice(-4) };
}

export type KeyStatus = {
  connected: boolean;
  last4: string | null;
};

export function allKeyStatus(userId: string): Record<Provider, KeyStatus> {
  const rows = all<{ provider: string; last4: string }>("SELECT provider, last4 FROM member_provider_keys WHERE user_id = ?", userId);
  const out = {} as Record<Provider, KeyStatus>;
  for (const p of PROVIDERS) {
    const row = rows.find((r) => r.provider === p);
    out[p] = { connected: Boolean(row), last4: row?.last4 ?? null };
  }
  return out;
}

/* --------------------------------- limits --------------------------------- */

export const DEFAULT_LIMITS = { images: 30, videos: 6, usd: 3 };
export const MAX_LIMIT = 500;
export const MAX_USD_LIMIT = 1000;
export { usdText };


/** Provider endpoints, as stored on a job. */
const ENDPOINTS: Record<Provider, string> = { google: "(endpoint LIKE 'google-ai.%' OR endpoint = 'google.omni-flash.video')", wavespeed: "endpoint LIKE 'wavespeed.%'" };

/** Failures that were refused before anything was sent to the provider: they do not count. */
const NOT_SENT = ["own_key_missing", "wavespeed_key_unreadable", "google_unsupported_control", "google_too_big", "google_model_retired", "google_key_unreadable", "google_refused", "wavespeed_no_key", "wavespeed_refused", "invalid_request"];

/** Jobs this member sent to the provider on their own key in the last 24 hours (failed ones included, refused ones not). */
export function ownKeyUsage(userId: string, provider: Provider): { images: number; videos: number; usd: number } {
  const marks = NOT_SENT.map(() => "?").join(",");
  const rows = all<{ kind: string; n: number; usd: number }>(
    `SELECT kind, COUNT(*) AS n, COALESCE(SUM(est_usd), 0) AS usd FROM jobs
      WHERE user_id = ? AND own_key = 1 AND ${ENDPOINTS[provider]} AND created_at > ? AND status != 'canceled'
        AND NOT (status = 'failed' AND error_code IN (${marks}))
      GROUP BY kind`,
    userId,
    Date.now() - 86_400_000,
    ...NOT_SENT,
  );
  const n = (kind: string) => rows.find((r) => r.kind === kind)?.n ?? 0;
  // Audio and music count toward the dollars only: the cap is on money, and they have no daily count.
  return { images: n("image"), videos: n("video"), usd: Math.round(rows.reduce((sum, r) => sum + r.usd, 0) * 1e6) / 1e6 };
}

export function limitsOf(userId: string, provider: Provider): { images: number; videos: number; usd: number } {
  const row = get<{ daily_images: number; daily_videos: number; daily_usd: number }>("SELECT daily_images, daily_videos, daily_usd FROM member_provider_keys WHERE user_id = ? AND provider = ?", userId, provider);
  return row ? { images: row.daily_images, videos: row.daily_videos, usd: row.daily_usd } : DEFAULT_LIMITS;
}

function limitValue(raw: unknown, what: string): number {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && /^\d{1,4}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(n) || n < 0 || n > MAX_LIMIT) throw badRequest(`El límite de ${what} tiene que ser un número entero de 0 a ${MAX_LIMIT}.`);
  return n;
}

/** Dollars: a number (or numeric text) from 0 to 1000, in cents. */
function usdValue(raw: unknown): number {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && /^\d{1,4}([.,]\d{1,2})?$/.test(raw.trim()) ? Number(raw.trim().replace(",", ".")) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > MAX_USD_LIMIT) throw badRequest(`El límite en dólares tiene que ser un número de 0 a ${MAX_USD_LIMIT}.`);
  return Math.round(n * 100) / 100;
}

/** `usd` is optional so older clients that send only images and videos keep working: the dollar cap then stays as it was. */
export function setLimits(userId: string, provider: Provider, raw: { images: unknown; videos: unknown; usd?: unknown }) {
  const images = limitValue(raw.images, "imágenes");
  const videos = limitValue(raw.videos, "videos");
  const usd = raw.usd === undefined ? null : usdValue(raw.usd);
  const changed = run("UPDATE member_provider_keys SET daily_images = ?, daily_videos = ?, daily_usd = COALESCE(?, daily_usd), updated_at = ? WHERE user_id = ? AND provider = ?", images, videos, usd, Date.now(), userId, provider).changes;
  if (changed === 0) throw badRequest("Guardá primero tu clave para poder ajustar el límite.");
}

export type DetailedStatus = KeyStatus & {
  /** The key is saved but cannot be opened (the server's master secret is gone or changed): paste it again. */
  unreadable: boolean;
  limits: { images: number; videos: number; usd?: number };
  usage: { images: number; videos: number; usd?: number };
};

const countsOnly = ({ images, videos }: { images: number; videos: number }) => ({ images, videos });

export function keyStatus(userId: string, provider: Provider): DetailedStatus {
  const base = allKeyStatus(userId)[provider];
  return {
    ...base,
    unreadable: base.connected && keyOf(userId, provider).state === "unreadable",
    // The dollar figures are only for providers whose prices we know and enforce (WaveSpeed); Google's card stays as it was.
    limits: provider === "wavespeed" ? limitsOf(userId, provider) : countsOnly(limitsOf(userId, provider)),
    usage: provider === "wavespeed" ? (base.connected ? ownKeyUsage(userId, provider) : { images: 0, videos: 0, usd: 0 }) : base.connected ? countsOnly(ownKeyUsage(userId, provider)) : { images: 0, videos: 0 },
  };
}

export function removeKey(userId: string, provider: Provider) {
  run("DELETE FROM member_provider_keys WHERE user_id = ? AND provider = ?", userId, provider);
}

export type KeyState = { state: "none" } | { state: "ready"; key: string } | { state: "unreadable" };

/** What a job of this member should do: no key (use the gateway), a key, or a key that cannot be opened. */
export function keyOf(userId: string, provider: Provider): KeyState {
  const row = get<{ secret: string }>("SELECT secret FROM member_provider_keys WHERE user_id = ? AND provider = ?", userId, provider);
  if (!row) return { state: "none" };
  try {
    const key = open(userId, provider, row.secret);
    remember(key);
    return { state: "ready", key };
  } catch {
    console.warn(`[keys] a saved ${provider} key could not be opened (master secret changed or data damaged)`);
    return { state: "unreadable" };
  }
}

/** Which providers this member has a key for (readable or not): what decides which models they can use. */
export function keysHeld(userId: string): Record<Provider, boolean> {
  const held = allKeyStatus(userId);
  return { google: held.google.connected, wavespeed: held.wavespeed.connected };
}
