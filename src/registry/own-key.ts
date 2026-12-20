/**
 * Putting the member's own keys first. A member who has saved a WaveSpeed key gets WaveSpeed models as the
 * default of each section, and the sections that run a fixed model (Ads formats, Apps) use that model's
 * WaveSpeed twin instead, so every section works on their key. Pure data, shared by server and browser.
 * A twin is only used when it can take what the request already has; otherwise the request stays as it was.
 */
import { getModel } from "./index";
import { resolveValues } from "./logic";
import type { KeysHeld } from "./access";
import type { ModelDef, Values } from "./types";

/** Gateway model id -> the WaveSpeed model that does the same job. */
export const OWN_KEY_TWINS: Record<string, string> = {
  "gpt-image-2": "wavespeed-gpt-image-2",
  "gpt-image-2.5-sunburst": "wavespeed-gpt-image-2",
  "gpt-image-2.5-flare": "wavespeed-gpt-image-2",
  "nano-banana-2": "wavespeed-nano-banana-pro",
  "nano-banana-2-lite": "wavespeed-nano-banana-pro",
  "nano-banana-pro": "wavespeed-nano-banana-pro",
  "flux-schnell": "wavespeed-flux-3-klein",
  "minimax-image-01": "wavespeed-seedream-5.5",
  "veo-3.1": "wavespeed-gemini-omni-flash",
  "veo-3.1-fast": "wavespeed-gemini-omni-flash",
  "veo-3.1-lite": "wavespeed-gemini-omni-flash",
  "google-omni-flash": "wavespeed-gemini-omni-flash",
  "seedance-1-lite": "wavespeed-seedance-2.6",
  "seedance-2.5": "wavespeed-seedance-2.6",
  "kling-3-pro": "wavespeed-kling-4",
  "kling-3-std": "wavespeed-kling-4",
  "kling-o1": "wavespeed-kling-4",
  "wan-3": "wavespeed-wan-3.0",
  "wan-3-prime": "wavespeed-wan-3.0",
  "wan-2.7": "wavespeed-wan-3.0",
  "wan-2.6": "wavespeed-wan-3.0",
  "minimax-h3": "wavespeed-minimax-h3",
  "minimax-h3-max": "wavespeed-minimax-h3",
  "hailuo-2.3": "wavespeed-minimax-h3",
  "hailuo-2.3-fast": "wavespeed-minimax-h3",
  "hailuo-02": "wavespeed-minimax-h3",
  "runway-gen-4.5": "wavespeed-ltx-2.5",
  "flux-3-video": "wavespeed-ltx-2.5",
  "happyhorse-1.1": "wavespeed-ltx-2.5",
  "happyhorse-1.0": "wavespeed-ltx-2.5",
  "heygen-avatar-iv": "wavespeed-infinitetalk",
  "minimax-speech-2.8-turbo": "wavespeed-minimax-speech-2.6",
  "minimax-speech-2.8-hd": "wavespeed-minimax-speech-2.6",
  "fish-s2.1-pro": "wavespeed-minimax-speech-2.6",
};

/**
 * The model to run instead of `model` on the member's own key, or null to keep `model`. `given` is the file
 * ids the request already has per slot: the twin has to take every one of them and not miss a required one.
 */
export function ownKeyTwin(model: ModelDef, held: KeysHeld | null | undefined, given: Record<string, unknown[]> = {}): ModelDef | null {
  if (model.requires || !held?.wavespeed) return null;
  const twin = getModel(OWN_KEY_TWINS[model.id]);
  if (!twin || twin.status !== "available" || twin.requires !== "wavespeed" || twin.output !== model.output) return null;
  const used = Object.entries(given).filter(([, ids]) => ids.length > 0);
  if (used.some(([slot]) => !twin.slots.some((s) => s.id === slot))) return null;
  if (twin.slots.some((s) => s.min > 0 && !(given[s.id]?.length > 0))) return null;
  return twin;
}

/**
 * What a job really runs: the model and values for the member's own key (the twin when there is one), else the
 * ones given. Quotes, stored costs and submissions all go through this, so the price shown is the price of the model that runs.
 */
export function ownKeyRun(model: ModelDef, values: Values, held: KeysHeld | null | undefined, given: Record<string, unknown[]> = {}): { model: ModelDef; values: Values } {
  const twin = ownKeyTwin(model, held, given);
  return twin ? { model: twin, values: twinValues(twin, values) } : { model, values };
}

/** The values for a twin: what still means something there is kept (also when only the capitals differ: "1K" -> "1k"). */
export function twinValues(twin: ModelDef, values: Values | Record<string, unknown>): Values {
  const raw: Record<string, unknown> = { ...values };
  for (const c of twin.controls) {
    const v = raw[c.id];
    if (c.type === "select" && typeof v === "string" && !c.options.some((o) => o.value === v)) {
      const same = c.options.find((o) => o.value.toLowerCase() === v.toLowerCase());
      if (same) raw[c.id] = same.value;
    }
  }
  return resolveValues(twin, raw, {});
}
