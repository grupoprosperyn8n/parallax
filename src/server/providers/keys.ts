import "server-only";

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

export function keyStatus(userId: string, provider: Provider): KeyStatus {
  const row = get<{ last4: string }>("SELECT last4 FROM member_provider_keys WHERE user_id = ? AND provider = ?", userId, provider);
  return { connected: Boolean(row), last4: row?.last4 ?? null };
}

export function allKeyStatus(userId: string): Record<Provider, KeyStatus> {
  const rows = all<{ provider: string; last4: string }>("SELECT provider, last4 FROM member_provider_keys WHERE user_id = ?", userId);
  const out = {} as Record<Provider, KeyStatus>;
  for (const p of PROVIDERS) {
    const row = rows.find((r) => r.provider === p);
    out[p] = { connected: Boolean(row), last4: row?.last4 ?? null };
  }
  return out;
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
  const all = allKeyStatus(userId);
  return { google: all.google.connected, wavespeed: all.wavespeed.connected };
}
