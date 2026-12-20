import "server-only";

import { models } from "@/registry";
import { keysHeld } from "../providers/keys";
import { isMotionModel, isStillModel } from "./validate";

export const DEFAULT_STILL_MODEL = "nano-banana-2";
export const DEFAULT_VIDEO_MODEL = "veo-3.1-lite";

/**
 * The models a new project and a first take start on. A member with their own WaveSpeed key starts on a
 * model that runs on it, so Cinema works on that key from the first press; everyone else keeps the usual ones.
 */
export function defaultModelIds(userId: string | null | undefined): { stillModelId: string; videoModelId: string } {
  const held = userId ? keysHeld(userId) : null;
  const own = (pick: (m: (typeof models)[number]) => boolean) => (held ? models.find((m) => m.ownDefault && m.requires && held[m.requires] && m.status === "available" && pick(m)) : undefined);
  return { stillModelId: own(isStillModel)?.id ?? DEFAULT_STILL_MODEL, videoModelId: own(isMotionModel)?.id ?? DEFAULT_VIDEO_MODEL };
}
