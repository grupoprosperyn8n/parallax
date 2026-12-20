/**
 * The model registry: every model the studio can run, as data.
 * To add a model, add one entry in `image.ts`, `video.ts` or `audio.ts`. The composer,
 * the live price, validation and the provider call all follow from that entry.
 */
import { musicModels, speechModels } from "./audio";
import { googleVideoModels } from "./google";
import { imageModels } from "./image";
import { videoModels } from "./video";
import { wavespeedImageModels, wavespeedMusicModels, wavespeedSpeechModels, wavespeedVideoModels } from "./wavespeed";
import type { KeysHeld } from "./access";
import type { ModelDef } from "./types";

export const models: ModelDef[] = [...imageModels, ...wavespeedImageModels, ...videoModels, ...googleVideoModels, ...wavespeedVideoModels, ...speechModels, ...wavespeedSpeechModels, ...musicModels, ...wavespeedMusicModels];

const byId = new Map(models.map((m) => [m.id, m]));

export function getModel(id: string | null | undefined): ModelDef | undefined {
  return id ? byId.get(id) : undefined;
}

/** Models for one studio or tool, in display order. */
export function modelsFor(surface: string): ModelDef[] {
  return models.filter((m) => m.surfaces.includes(surface));
}

/** The model a surface opens on: the first featured one that can run. */
export function defaultModel(surface: string, held?: KeysHeld | null): ModelDef | undefined {
  const list = modelsFor(surface).filter((m) => m.status === "available");
  // A member with their own key gets a model that runs on it first, so the section works on that key.
  const own = held ? list.find((m) => m.ownDefault && m.requires && held[m.requires]) : undefined;
  if (own) return own;
  return list.find((m) => m.featured) ?? list[0];
}

export * from "./types";
export * from "./logic";
export { quoteUsd, catalogEndpoint } from "./quote";
export { isWaveSpeedEndpoint } from "./wavespeed";
export { inputSeconds as inputSecondsOf } from "./wavespeed-prices";
export { OMNI_MODEL, VEO_RETIRED_NOTE, isOmniEndpoint } from "./google";
export { accessNote, type KeysHeld } from "./access";
export { OWN_KEY_TWINS, ownKeyRun, ownKeyTwin, twinValues } from "./own-key";
