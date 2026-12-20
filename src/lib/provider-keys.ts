"use client";

import useSWR from "swr";
import { accessNote, type KeysHeld, type ModelDef } from "@/registry";
import { fetcher } from "./api";

/** Where a member saves their provider keys. */
export const AI_KEYS_HREF = "/settings#ai-keys";

/** Which provider keys the member has saved, or null while that is still loading. Signed out means none. */
export function useKeysHeld(): KeysHeld | null {
  const { data, error } = useSWR<{ providers: Record<string, { connected: boolean }> }>("/api/account/ai-keys", fetcher, { shouldRetryOnError: false });
  if (error) return {};
  if (!data) return null;
  return { google: data.providers.google?.connected, wavespeed: data.providers.wavespeed?.connected };
}

/** The model as this member can use it: unavailable, with the reason, when it needs a key they have not saved (or is retired for them). */
export function withAccess(model: ModelDef, keys: KeysHeld | null): ModelDef {
  if (!keys || model.status !== "available" || (!model.requires && !model.retiredWithKey)) return model;
  const note = accessNote(model, keys);
  return note ? { ...model, status: "offline", statusNote: note } : model;
}

/** True when the model is unavailable only because a key is missing: the picker links to the settings. */
export const needsKey = (model: ModelDef) => Boolean(model.requires) && model.status !== "available";
