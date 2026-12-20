import "server-only";

import { inputSeconds } from "@/registry/wavespeed-prices";
import type { ModelDef } from "@/registry";
import type { AssetRow } from "./assets";
import { get } from "./db";

/** Length in seconds of the first video or audio file in a request, for the models priced by input length. */
export function inputSecondsOf(model: ModelDef, files: Record<string, AssetRow[]>): number | null {
  const timed = model.slots.filter((s) => s.accept.some((a) => a === "video" || a === "audio"));
  return inputSeconds(timed.flatMap((s) => (files[s.id] ?? []).map((a) => a.duration)));
}

/** The same, from file ids a REST quote was given. Only the member's own files are read; any other id counts as unknown. */
export function inputSecondsOfIds(userId: string, model: ModelDef, raw: Record<string, unknown> | null): number | null {
  if (!raw) return null;
  const timed = model.slots.filter((s) => s.accept.some((a) => a === "video" || a === "audio"));
  const durations: Array<number | null> = [];
  for (const slot of timed) {
    const ids = raw[slot.id];
    if (!Array.isArray(ids)) continue;
    for (const id of ids.slice(0, 20)) {
      const row = typeof id === "string" ? get<{ duration: number | null }>("SELECT duration FROM assets WHERE id = ? AND user_id = ? AND deleted_at IS NULL", id, userId) : undefined;
      durations.push(row?.duration ?? null);
    }
  }
  return inputSeconds(durations);
}
