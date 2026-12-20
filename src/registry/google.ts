/**
 * Gemini Omni Flash: Google's video model in the Gemini API, which replaced Veo 3.1 there (the Veo 3.1
 * preview models were shut down on 2026-10-22). It runs only on the member's own Google key and is
 * called directly, so its endpoint is described here and not in `treg-catalog.json`.
 *
 * Docs: https://ai.google.dev/gemini-api/docs/omni  (model code `gemini-omni-1.2-flash`, Interactions
 * API, durations 3 to 15 s, 360p/720p/1080p/4k, 16:9 or 9:16, native audio with no on/off field)
 *       https://ai.google.dev/gemini-api/docs/deprecations
 */
import { aspect, compact, duration, opt, resolution } from "./helpers";
import type { CatalogEndpoint } from "./quote";
import type { BuildContext, ModelDef } from "./types";

export const OMNI_ENDPOINT = "google.omni-flash.video";
/** Google's current official model code. */
export const OMNI_MODEL = "gemini-omni-1.2-flash";

export const googleEndpoints: Record<string, CatalogEndpoint> = {
  [OMNI_ENDPOINT]: {
    provider: "google",
    platform: null,
    name: "Google: Gemini Omni Flash",
    method: "POST",
    path: "/v1beta/interactions",
    params: [],
    cost: null,
    async: { interval: 5, success: ["completed"], failure: ["failed"] },
  },
};

/** True for the endpoint we call on a member's Google key without going through the gateway catalogue. */
export const isOmniEndpoint = (id: string) => id === OMNI_ENDPOINT;

export const omniFlash: ModelDef = {
  id: "google-omni-flash",
  kind: "video",
  name: "Gemini Omni Flash · Google",
  vendor: "Google",
  tagline: "Video de 3 a 15 segundos con sonido, desde texto o desde una imagen inicial. Necesita tu clave de Google (Configuración › Claves de IA).",
  badges: ["Google", "Sonido"],
  status: "available",
  requires: "google",
  surfaces: ["video"],
  prompt: { required: true, maxLength: 2500, placeholder: "Describí la toma: sujeto, acción, cámara, luz." },
  slots: [{ id: "start", label: "Fotograma inicial", hint: "El video parte de esta imagen.", accept: ["image"], min: 0, max: 1 }],
  controls: [aspect(["16:9", "9:16"], "16:9"), duration({ min: 3, max: 15 }, 5), resolution(["360p", "720p", "1080p", "4k"].map((v) => opt(v, v === "4k" ? "4K" : v)), "720p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 90,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    return {
      endpoint: OMNI_ENDPOINT,
      body: compact({
        model: OMNI_MODEL,
        prompt,
        duration: Number(values.duration),
        resolution: values.resolution,
        aspect_ratio: values.aspect,
        frame_images: first ? [{ type: "image_url", image_url: { url: first.url }, frame_type: "first_frame" }] : undefined,
      }),
    };
  },
};

export const googleVideoModels: ModelDef[] = [omniFlash];

/** The Veo 3.1 entries, retired in the Gemini API: a member with a Google key is pointed at the new model. */
export const VEO_RETIRED_NOTE = "Google retiró Veo 3.1 de su API. Elegí Gemini Omni Flash · Google.";
