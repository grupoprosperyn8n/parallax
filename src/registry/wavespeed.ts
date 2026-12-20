/**
 * WaveSpeed models. They run only on the member's own WaveSpeed key, called directly (never through
 * the gateway), so their endpoints are described here and not in `treg-catalog.json`. There is no
 * price in the catalogue: quotes answer with the smallest step.
 *
 * Docs used (read 2026-12-20):
 *   https://wavespeed.ai/docs/submit-task          POST /api/v3/{model_id}, Bearer key, response data.id
 *   https://wavespeed.ai/docs/get-result           GET /api/v3/predictions/{id}/result, status values, outputs
 *   https://wavespeed.ai/docs/check-balance        GET /api/v3/balance, data.balance in USD
 *   https://wavespeed.ai/docs/upload-files-api     POST /api/v3/media/uploads, then PUT; files kept 7 days
 *   https://wavespeed.ai/docs/error-codes          task error codes (1200 moderation, 1407 credits ...)
 *   https://wavespeed.ai/models/bytedance/seedream-v5.5 and /edit
 *   https://wavespeed.ai/models/minimax/h3/text-to-video and /image-to-video
 *   https://wavespeed.ai/docs/docs-api/alibaba/alibaba-wan-3.0-text-to-video and -image-to-video
 */
import { aspect, audio, compact, duration, opt, resolution, select } from "./helpers";
import type { CatalogEndpoint } from "./quote";
import type { BuildContext, MediaSlot, ModelDef } from "./types";

const POLL = { interval: 5, statusPath: "data.status", success: ["completed"], failure: ["failed", "cancelled", "timeout", "deleted"] };

function endpoint(id: string, name: string, path: string): [string, CatalogEndpoint] {
  return [id, { provider: "wavespeed", platform: null, name, method: "POST", path, params: [], cost: null, async: POLL }];
}

export const wavespeedEndpoints: Record<string, CatalogEndpoint> = Object.fromEntries([
  endpoint("wavespeed.seedream-5-5.text-to-image", "WaveSpeed: Seedream 5.5", "/api/v3/bytedance/seedream-v5.5"),
  endpoint("wavespeed.seedream-5-5.edit", "WaveSpeed: Seedream 5.5 Edit", "/api/v3/bytedance/seedream-v5.5/edit"),
  endpoint("wavespeed.minimax-h3.text-to-video", "WaveSpeed: MiniMax H3 text to video", "/api/v3/minimax/h3/text-to-video"),
  endpoint("wavespeed.minimax-h3.image-to-video", "WaveSpeed: MiniMax H3 image to video", "/api/v3/minimax/h3/image-to-video"),
  endpoint("wavespeed.wan-3-0.text-to-video", "WaveSpeed: Wan 3.0 text to video", "/api/v3/alibaba/wan-3.0/text-to-video"),
  endpoint("wavespeed.wan-3-0.image-to-video", "WaveSpeed: Wan 3.0 image to video", "/api/v3/alibaba/wan-3.0/image-to-video"),
]);

/** True for an endpoint we call on a member's WaveSpeed key. */
export const isWaveSpeedEndpoint = (id: string) => id.startsWith("wavespeed.");

const NEEDS_KEY = "Necesita tu clave de WaveSpeed (Configuración › Claves de IA).";

const IMAGE_RATIOS = ["1:1", "1:2", "2:1", "1:3", "3:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "9:21", "21:9"];
const FRAMES = (id: "start" | "end", label: string, hint: string): MediaSlot =>
  id === "start"
    ? { id, label, hint, accept: ["image"], min: 0, max: 1 }
    : { id, label, hint, accept: ["image"], min: 0, max: 1, when: { "slot:start": "filled" } };

/** "auto" (take the shape from the first picture) is only offered while there is a picture to take it from. */
const withAuto = (slot: string, values: string[], first: string) => [opt("auto", "Igual a la imagen", { when: { [`slot:${slot}`]: "filled" } }), opt(first), ...values.filter((v) => v !== first).map((v) => opt(v))];

const seedream: ModelDef = {
  id: "wavespeed-seedream-5.5",
  kind: "image",
  name: "Seedream 5.5 · WaveSpeed",
  vendor: "ByteDance",
  tagline: `Texto a imagen y edición con fotos de producto. ${NEEDS_KEY}`,
  badges: ["WaveSpeed"],
  status: "available",
  requires: "wavespeed",
  surfaces: ["image"],
  prompt: { required: true, maxLength: 4000, placeholder: "Describí la imagen, o lo que querés cambiar en las fotos." },
  slots: [{ id: "refs", label: "Referencias", hint: "Fotos a editar o combinar (hasta 10). Sin fotos, crea la imagen desde el texto.", accept: ["image"], min: 0, max: 10 }],
  controls: [
    { ...aspect(withAuto("refs", IMAGE_RATIOS, "1:1"), "auto") },
    resolution(["1k", "1.5k", "2k", "3k"], "1k"),
  ],
  batch: { max: 4, native: false },
  output: "image",
  eta: 30,
  build({ prompt, values, media }: BuildContext) {
    const refs = media.refs ?? [];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    if (refs.length > 0) {
      return {
        endpoint: "wavespeed.seedream-5-5.edit",
        body: compact({ prompt, images: refs.map((r) => r.url), aspect_ratio: ratio, resolution: values.resolution, output_format: "png" }),
      };
    }
    return { endpoint: "wavespeed.seedream-5-5.text-to-image", body: compact({ prompt, aspect_ratio: ratio, resolution: values.resolution, output_format: "png" }) };
  },
};

const VIDEO_PROMPT = { required: true, maxLength: 2500, placeholder: "Describí la toma: sujeto, acción, cámara, luz." };

const minimax: ModelDef = {
  id: "wavespeed-minimax-h3",
  kind: "video",
  name: "MiniMax H3 · WaveSpeed",
  vendor: "MiniMax",
  tagline: `Video desde texto o desde una imagen inicial. Con imagen inicial el video toma el formato de esa imagen: el formato elegido no se aplica. ${NEEDS_KEY}`,
  badges: ["WaveSpeed"],
  status: "available",
  requires: "wavespeed",
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: [FRAMES("start", "Fotograma inicial", "El video parte de esta imagen y toma su formato (no se recorta ni se rellena para ajustarlo al formato elegido)."), FRAMES("end", "Fotograma final", "La toma termina en esta imagen.")],
  // With a first frame the shape comes from that picture: the ratio is not sent, and not an error.
  controls: [{ ...aspect(["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"], "16:9"), when: { "slot:start": "empty" } }, duration({ min: 4, max: 15 }, 5), resolution(["768p", "2k"], "768p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 120,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const last = media.end?.[0];
    if (first) {
      return {
        endpoint: "wavespeed.minimax-h3.image-to-video",
        body: compact({ prompt, image: first.url, last_image: last?.url, resolution: values.resolution, duration: Number(values.duration) }),
      };
    }
    return {
      endpoint: "wavespeed.minimax-h3.text-to-video",
      body: compact({ prompt, aspect_ratio: values.aspect, resolution: values.resolution, duration: Number(values.duration) }),
    };
  },
};

const WAN_RATIOS = ["16:9", "9:16", "1:1", "4:3", "3:4"];

const wan: ModelDef = {
  id: "wavespeed-wan-3.0",
  kind: "video",
  name: "Wan 3.0 · WaveSpeed",
  vendor: "Alibaba",
  tagline: `Video de hasta 30 segundos, vertical incluido, con sonido. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Sonido"],
  status: "available",
  requires: "wavespeed",
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: [FRAMES("start", "Fotograma inicial", "Con una imagen, el video parte de ella."), FRAMES("end", "Fotograma final", "La toma termina en esta imagen.")],
  controls: [
    aspect(withAuto("start", WAN_RATIOS, "16:9"), "auto"),
    duration({ min: 2, max: 30 }, 5),
    select("resolution", "Resolución", ["480p", "720p", "1080p"].map((v) => opt(v)), "720p"),
    audio(true),
  ],
  batch: { max: 4, native: false },
  output: "video",
  eta: 150,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const last = media.end?.[0];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    const common = { prompt, aspect_ratio: ratio, resolution: values.resolution, duration: Number(values.duration), generate_audio: Boolean(values.audio) };
    if (first) return { endpoint: "wavespeed.wan-3-0.image-to-video", body: compact({ ...common, image: first.url, last_image: last?.url }) };
    return { endpoint: "wavespeed.wan-3-0.text-to-video", body: compact(common) };
  },
};

export const wavespeedImageModels: ModelDef[] = [seedream];
export const wavespeedVideoModels: ModelDef[] = [minimax, wan];
