/**
 * More WaveSpeed models, all on the member's own key through the same direct client as the first
 * three (see `wavespeed.ts`). Every endpoint, field and allowed value below was read on 2026-12-20
 * from the model's own page and its `/llms.txt`; a control the page does not list is not offered.
 * The price rules are in `wavespeed-prices.ts`.
 *
 *   https://wavespeed.ai/models/google/gemini-omni-1.2-flash/text-to-video  and /image-to-video
 *   https://wavespeed.ai/models/google/gemini-omni-1.2-flash/reference-to-video  (read 2026-12-22)
 *   https://wavespeed.ai/models/kwaivgi/kling-v4.0/text-to-video            and /image-to-video
 *   https://wavespeed.ai/models/bytedance/seedance-2.6/text-to-video        and /image-to-video
 *   https://wavespeed.ai/models/vidu/q4/reference-to-video
 *   https://wavespeed.ai/models/lightricks/ltx-2.5/text-to-video            and /image-to-video
 *   https://wavespeed.ai/models/wavespeed-ai/infinitetalk
 *   https://wavespeed.ai/models/wavespeed-ai/video-upscaler and video-upscaler-pro
 *   https://wavespeed.ai/models/wavespeed-ai/image-upscaler and image-background-remover
 *   https://wavespeed.ai/models/google/nano-banana-pro/text-to-image       and /edit
 *   https://wavespeed.ai/models/openai/gpt-image-2/text-to-image            and /edit
 *   https://wavespeed.ai/models/wavespeed-ai/flux-3-klein-image-distilled/text-to-image and /edit
 *   https://wavespeed.ai/models/minimax/speech-2.6-turbo
 *   https://wavespeed.ai/models/minimax/music-2.5
 */
import { aspect, compact, duration, opt, resolution, select, slider, text, toggle } from "./helpers";
import type { CatalogEndpoint } from "./quote";
import type { BuildContext, ModelDef } from "./types";
import { FRAMES, NEEDS_KEY, VIDEO_PROMPT, endpoint, res, withAuto } from "./wavespeed-kit";
import { voiceEndpoints, voiceMusicModels, voiceSpeechModels, voiceVideoModels } from "./wavespeed-voice";

export const moreEndpoints: Record<string, CatalogEndpoint> = { ...voiceEndpoints, ...Object.fromEntries([
  endpoint("wavespeed.gemini-omni-flash.text-to-video", "WaveSpeed: Gemini Omni Flash text to video", "/api/v3/google/gemini-omni-1.2-flash/text-to-video"),
  endpoint("wavespeed.gemini-omni-flash.image-to-video", "WaveSpeed: Gemini Omni Flash image to video", "/api/v3/google/gemini-omni-1.2-flash/image-to-video"),
  endpoint("wavespeed.gemini-omni-flash.reference-to-video", "WaveSpeed: Gemini Omni Flash reference to video", "/api/v3/google/gemini-omni-1.2-flash/reference-to-video"),
  endpoint("wavespeed.kling-4.text-to-video", "WaveSpeed: Kling 4.0 text to video", "/api/v3/kwaivgi/kling-v4.0/text-to-video"),
  endpoint("wavespeed.kling-4.image-to-video", "WaveSpeed: Kling 4.0 image to video", "/api/v3/kwaivgi/kling-v4.0/image-to-video"),
  endpoint("wavespeed.seedance-2-6.text-to-video", "WaveSpeed: Seedance 2.6 text to video", "/api/v3/bytedance/seedance-2.6/text-to-video"),
  endpoint("wavespeed.seedance-2-6.image-to-video", "WaveSpeed: Seedance 2.6 image to video", "/api/v3/bytedance/seedance-2.6/image-to-video"),
  endpoint("wavespeed.vidu-q4.reference-to-video", "WaveSpeed: Vidu Q4 reference to video", "/api/v3/vidu/q4/reference-to-video"),
  endpoint("wavespeed.ltx-2-5.text-to-video", "WaveSpeed: LTX 2.5 text to video", "/api/v3/lightricks/ltx-2.5/text-to-video"),
  endpoint("wavespeed.ltx-2-5.image-to-video", "WaveSpeed: LTX 2.5 image to video", "/api/v3/lightricks/ltx-2.5/image-to-video"),
  endpoint("wavespeed.infinitetalk", "WaveSpeed: InfiniteTalk", "/api/v3/wavespeed-ai/infinitetalk"),
  endpoint("wavespeed.video-upscaler", "WaveSpeed: Video Upscaler", "/api/v3/wavespeed-ai/video-upscaler"),
  endpoint("wavespeed.video-upscaler-pro", "WaveSpeed: Video Upscaler Pro", "/api/v3/wavespeed-ai/video-upscaler-pro"),
  endpoint("wavespeed.image-upscaler", "WaveSpeed: Image Upscaler", "/api/v3/wavespeed-ai/image-upscaler"),
  endpoint("wavespeed.background-remover", "WaveSpeed: Image Background Remover", "/api/v3/wavespeed-ai/image-background-remover"),
  endpoint("wavespeed.nano-banana-pro.text-to-image", "WaveSpeed: Nano Banana Pro", "/api/v3/google/nano-banana-pro/text-to-image"),
  endpoint("wavespeed.nano-banana-pro.edit", "WaveSpeed: Nano Banana Pro Edit", "/api/v3/google/nano-banana-pro/edit"),
  endpoint("wavespeed.gpt-image-2.text-to-image", "WaveSpeed: GPT Image 2", "/api/v3/openai/gpt-image-2/text-to-image"),
  endpoint("wavespeed.gpt-image-2.edit", "WaveSpeed: GPT Image 2 Edit", "/api/v3/openai/gpt-image-2/edit"),
  endpoint("wavespeed.flux-3-klein.text-to-image", "WaveSpeed: FLUX 3 Klein", "/api/v3/wavespeed-ai/flux-3-klein-image-distilled/text-to-image"),
  endpoint("wavespeed.flux-3-klein.edit", "WaveSpeed: FLUX 3 Klein Edit", "/api/v3/wavespeed-ai/flux-3-klein-image-distilled/edit"),
  endpoint("wavespeed.minimax-speech-2-6", "WaveSpeed: MiniMax Speech 2.6 Turbo", "/api/v3/minimax/speech-2.6-turbo"),
  endpoint("wavespeed.minimax-music-2-5", "WaveSpeed: MiniMax Music 2.5", "/api/v3/minimax/music-2.5"),
]) };

const BADGES = ["WaveSpeed"];
const COMMON = { badges: BADGES, status: "available", requires: "wavespeed" } as const;
const SHAPES = ["16:9", "9:16"];
/** The shape of the video. Not offered, and not sent, when the first picture sets it. */
const shapeOf = (values: string[], first: string) => ({ ...aspect(values, first), when: { "slot:start": "empty" } });
const startEnd = [FRAMES("start", "Fotograma inicial", "El video parte de esta imagen."), FRAMES("end", "Fotograma final", "La toma termina en esta imagen.")];

/* ---------------------------------- video --------------------------------- */

const geminiOmni: ModelDef = {
  ...COMMON,
  id: "wavespeed-gemini-omni-flash",
  kind: "video",
  name: "Gemini Omni Flash · WaveSpeed",
  vendor: "Google",
  tagline: `Video desde texto o desde una imagen, hasta 4K. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K"],
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: startEnd,
  controls: [aspect(SHAPES, "16:9"), duration({ min: 3, max: 15 }, 5), resolution(res("360p", "720p", "1080p", "4k"), "720p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 150,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const common = { prompt, aspect_ratio: values.aspect, resolution: values.resolution, duration: Number(values.duration) };
    if (first) return { endpoint: "wavespeed.gemini-omni-flash.image-to-video", body: compact({ ...common, image: first.url, last_image: media.end?.[0]?.url }) };
    return { endpoint: "wavespeed.gemini-omni-flash.text-to-video", body: compact(common) };
  },
};

/** Several pictures and short clips of the same product in: the model sees how it looks and works instead of guessing. */
const geminiOmniReference: ModelDef = {
  ...COMMON,
  id: "wavespeed-gemini-omni-reference",
  kind: "video",
  name: "Gemini Omni Flash · Referencias · WaveSpeed",
  vendor: "Google",
  tagline: `Video que respeta cómo es y cómo funciona tu producto, a partir de fotos y videos cortos. Llega a 4K. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K", "Producto"],
  surfaces: ["video"],
  prompt: { ...VIDEO_PROMPT, placeholder: "Describí el video. Nombrá las fotos como <IMAGE_REF_0>, <IMAGE_REF_1>… y los videos como <VIDEO_REF_0>…, en el orden en que los cargaste." },
  slots: [
    { id: "refs", label: "Fotos del producto", hint: "De 1 a 10 fotos que muestran cómo se ve y cómo funciona. La primera es <IMAGE_REF_0>.", accept: ["image"], min: 1, max: 10 },
    { id: "videos", label: "Videos de referencia", hint: "Opcional: hasta 3, de 3 segundos como máximo, que muestran cómo funciona. El gasto estimado no incluye lo que WaveSpeed pueda sumar por ellos.", accept: ["video"], min: 0, max: 3, maxSeconds: 3 },
  ],
  controls: [aspect(SHAPES, "16:9"), duration({ min: 3, max: 15 }, 8), resolution(res("360p", "720p", "1080p", "4k"), "720p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 150,
  build({ prompt, values, media }: BuildContext) {
    const videos = (media.videos ?? []).map((r) => r.url);
    return {
      endpoint: "wavespeed.gemini-omni-flash.reference-to-video",
      body: compact({ prompt, images: (media.refs ?? []).map((r) => r.url), reference_videos: videos.length ? videos : undefined, aspect_ratio: values.aspect, resolution: values.resolution, duration: Number(values.duration) }),
    };
  },
};

const KLING_RATIOS = ["16:9", "9:16", "1:1", "21:9"];
const kling: ModelDef = {
  ...COMMON,
  id: "wavespeed-kling-4",
  kind: "video",
  name: "Kling 4.0 · WaveSpeed",
  vendor: "Kuaishou",
  tagline: `Video de hasta 30 segundos, nativo en 4K, desde texto o desde una imagen. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K"],
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: startEnd,
  controls: [aspect(withAuto("start", KLING_RATIOS, "16:9"), "auto"), duration({ min: 3, max: 30 }, 5), resolution(res("720p", "1080p", "4k"), "720p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 240,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    const common = { prompt, aspect_ratio: ratio, resolution: values.resolution, duration: Number(values.duration) };
    if (first) return { endpoint: "wavespeed.kling-4.image-to-video", body: compact({ ...common, image: first.url, last_image: media.end?.[0]?.url }) };
    return { endpoint: "wavespeed.kling-4.text-to-video", body: compact(common) };
  },
};

const seedance: ModelDef = {
  ...COMMON,
  id: "wavespeed-seedance-2.6",
  kind: "video",
  name: "Seedance 2.6 · WaveSpeed",
  vendor: "ByteDance",
  tagline: `Video con sonido de hasta 30 segundos y 4K, desde texto o desde una imagen. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K", "Sonido"],
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: startEnd,
  controls: [
    shapeOf(["16:9", "9:16", "4:3", "3:4", "1:1", "21:9"], "16:9"),
    duration({ min: 4, max: 30 }, 5),
    resolution(res("720p", "1080p", "4k"), "720p"),
    toggle("audio", "Sonido", true, { hint: "Genera diálogos, efectos y ambiente con el video." }),
  ],
  batch: { max: 4, native: false },
  output: "video",
  eta: 240,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const common = { prompt, resolution: values.resolution, duration: Number(values.duration), generate_audio: Boolean(values.audio) };
    if (first) return { endpoint: "wavespeed.seedance-2-6.image-to-video", body: compact({ ...common, image: first.url, last_image: media.end?.[0]?.url }) };
    return { endpoint: "wavespeed.seedance-2-6.text-to-video", body: compact({ ...common, aspect_ratio: values.aspect }) };
  },
};

const vidu: ModelDef = {
  ...COMMON,
  id: "wavespeed-vidu-q4-reference",
  kind: "video",
  name: "Vidu Q4 · Referencias · WaveSpeed",
  vendor: "Vidu",
  tagline: `Video que mantiene tu producto igual a partir de varias fotos (hasta 15). Llega a 4K. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K", "Producto"],
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: [{ id: "refs", label: "Fotos del producto", hint: "De 1 a 15 fotos del mismo producto, desde distintos ángulos.", accept: ["image"], min: 1, max: 15 }],
  controls: [
    aspect(["16:9", "9:16", "1:1", "3:4", "4:3"], "16:9"),
    duration({ min: 3, max: 16 }, 5),
    resolution(res("540p", "720p", "1080p", "2k", "4k"), "720p"),
    toggle("audio", "Sonido", true),
  ],
  batch: { max: 4, native: false },
  output: "video",
  eta: 200,
  build({ prompt, values, media }: BuildContext) {
    return {
      endpoint: "wavespeed.vidu-q4.reference-to-video",
      body: compact({ prompt, images: (media.refs ?? []).map((r) => r.url), aspect_ratio: values.aspect, resolution: values.resolution, duration: Number(values.duration), generate_audio: Boolean(values.audio) }),
    };
  },
};

const ltx: ModelDef = {
  ...COMMON,
  id: "wavespeed-ltx-2.5",
  ownDefault: true,
  kind: "video",
  name: "LTX 2.5 · WaveSpeed",
  vendor: "Lightricks",
  tagline: `Video con sonido de 5 a 20 segundos, hasta 4K, de los más livianos. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K", "Sonido"],
  surfaces: ["video"],
  prompt: VIDEO_PROMPT,
  slots: startEnd,
  controls: [shapeOf(SHAPES, "16:9"), duration({ min: 5, max: 20 }, 5), resolution(res("720p", "1080p", "2k", "4k"), "720p")],
  batch: { max: 4, native: false },
  output: "video",
  eta: 150,
  build({ prompt, values, media }: BuildContext) {
    const first = media.start?.[0];
    const common = { prompt, resolution: values.resolution, duration: Number(values.duration) };
    if (first) return { endpoint: "wavespeed.ltx-2-5.image-to-video", body: compact({ ...common, image: first.url, last_image: media.end?.[0]?.url }) };
    return { endpoint: "wavespeed.ltx-2-5.text-to-video", body: compact({ ...common, aspect_ratio: values.aspect }) };
  },
};

/** A portrait and a voice recording in, a talking presenter out. The price follows the length of the recording. */
const infinitetalk: ModelDef = {
  ...COMMON,
  id: "wavespeed-infinitetalk",
  ownDefault: true,
  kind: "video",
  name: "InfiniteTalk · WaveSpeed",
  vendor: "WaveSpeed",
  tagline: `Hace hablar un retrato con tu grabación de voz, hasta 10 minutos. El gasto depende de lo que dure el audio. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Lip sync"],
  surfaces: ["video", "avatar"],
  prompt: { required: false, maxLength: 1500, label: "Indicaciones", placeholder: "Opcional: cómo se ve y se mueve la persona." },
  slots: [
    { id: "portrait", label: "Retrato", hint: "Una foto nítida de una sola persona.", accept: ["image"], min: 1, max: 1 },
    { id: "voice", label: "Grabación de voz", hint: "El audio que dice la persona (hasta 10 minutos).", accept: ["audio"], min: 1, max: 1 },
  ],
  controls: [resolution(["480p", "720p"].map((v) => opt(v)), "480p")],
  batch: { max: 2, native: false },
  output: "video",
  eta: 240,
  build({ prompt, values, media }: BuildContext) {
    return { endpoint: "wavespeed.infinitetalk", body: compact({ image: media.portrait?.[0]?.url, audio: media.voice?.[0]?.url, prompt: prompt || undefined, resolution: values.resolution }) };
  },
};

/* --------------------------------- tools ---------------------------------- */

const videoUpscaler = (id: string, endpointId: string, name: string, tagline: string): ModelDef => ({
  ...COMMON,
  id,
  kind: "video",
  name,
  vendor: "WaveSpeed",
  tagline: `${tagline} Lleva un video que ya tenés a más resolución. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Mejora"],
  surfaces: ["video", "upscale"],
  prompt: null,
  slots: [{ id: "video", label: "Video", hint: "Un video de tu biblioteca.", accept: ["video"], min: 1, max: 1 }],
  controls: [resolution(res("720p", "1080p", "2k", "4k"), "4k", "Mejorar a")],
  batch: { max: 1, native: false },
  output: "video",
  eta: 180,
  build({ values, media }: BuildContext) {
    return { endpoint: endpointId, body: compact({ video: media.video?.[0]?.url, target_resolution: values.resolution }) };
  },
});

const imageUpscaler: ModelDef = {
  ...COMMON,
  id: "wavespeed-image-upscaler",
  kind: "image",
  name: "Mejorar imagen · WaveSpeed",
  vendor: "WaveSpeed",
  tagline: `Lleva una imagen que ya tenés a 2K, 4K u 8K. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Mejora"],
  surfaces: ["image", "upscale"],
  prompt: null,
  slots: [{ id: "image", label: "Imagen", hint: "Una imagen de tu biblioteca.", accept: ["image"], min: 1, max: 1 }],
  controls: [resolution(res("2k", "4k", "8k"), "4k", "Mejorar a")],
  batch: { max: 1, native: false },
  output: "image",
  eta: 30,
  build({ values, media }: BuildContext) {
    return { endpoint: "wavespeed.image-upscaler", body: compact({ image: media.image?.[0]?.url, target_resolution: values.resolution, output_format: "png" }) };
  },
};

const backgroundRemover: ModelDef = {
  ...COMMON,
  id: "wavespeed-background-remover",
  kind: "image",
  name: "Quitar fondo · WaveSpeed",
  vendor: "WaveSpeed",
  tagline: `Deja el producto o la persona sin fondo. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Mejora"],
  surfaces: ["image", "upscale"],
  prompt: null,
  slots: [{ id: "image", label: "Imagen", hint: "Una imagen de tu biblioteca.", accept: ["image"], min: 1, max: 1 }],
  controls: [],
  batch: { max: 1, native: false },
  output: "image",
  eta: 20,
  build({ media }: BuildContext) {
    return { endpoint: "wavespeed.background-remover", body: compact({ image: media.image?.[0]?.url }) };
  },
};

/* --------------------------------- images --------------------------------- */

const IMAGE_RATIOS = ["1:1", "1:2", "2:1", "1:3", "3:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "9:21", "21:9"];
const NANO_RATIOS = ["1:1", "3:2", "2:3", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"];
const refsSlot = (max: number) => ({ id: "refs", label: "Referencias", hint: `Fotos a editar o combinar (hasta ${max}). Sin fotos, crea la imagen desde el texto.`, accept: ["image" as const], min: 0, max });
const IMAGE_PROMPT = { required: true, maxLength: 4000, placeholder: "Describí la imagen, o lo que querés cambiar en las fotos." };

const nanoBananaPro: ModelDef = {
  ...COMMON,
  id: "wavespeed-nano-banana-pro",
  ownDefault: true,
  kind: "image",
  name: "Nano Banana Pro · WaveSpeed",
  vendor: "Google",
  tagline: `Imagen y edición con fotos de producto, hasta 4K y 14 referencias. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K"],
  surfaces: ["image"],
  prompt: IMAGE_PROMPT,
  slots: [refsSlot(14)],
  controls: [aspect(withAuto("refs", NANO_RATIOS, "1:1"), "auto"), resolution(res("1k", "2k", "4k"), "1k")],
  batch: { max: 4, native: false },
  output: "image",
  eta: 40,
  build({ prompt, values, media }: BuildContext) {
    const refs = media.refs ?? [];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    const common = { prompt, aspect_ratio: ratio, resolution: values.resolution, output_format: "png" };
    if (refs.length) return { endpoint: "wavespeed.nano-banana-pro.edit", body: compact({ ...common, images: refs.map((r) => r.url) }) };
    return { endpoint: "wavespeed.nano-banana-pro.text-to-image", body: compact(common) };
  },
};

const gptImage: ModelDef = {
  ...COMMON,
  id: "wavespeed-gpt-image-2",
  kind: "image",
  name: "GPT Image 2 · WaveSpeed",
  vendor: "OpenAI",
  tagline: `Imagen y edición con fotos de producto, texto legible, hasta 4K. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "4K"],
  surfaces: ["image"],
  prompt: IMAGE_PROMPT,
  // The page does not state how many pictures it takes; six is well inside what its price examples cover.
  slots: [refsSlot(6)],
  controls: [
    aspect(withAuto("refs", IMAGE_RATIOS, "1:1"), "auto"),
    resolution(res("1k", "2k", "4k"), "1k"),
    select("quality", "Calidad", [opt("low", "Baja"), opt("medium", "Media"), opt("high", "Alta")], "medium"),
  ],
  batch: { max: 4, native: false },
  output: "image",
  eta: 60,
  build({ prompt, values, media }: BuildContext) {
    const refs = media.refs ?? [];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    const common = { prompt, aspect_ratio: ratio, resolution: values.resolution, quality: values.quality, output_format: "png" };
    if (refs.length) return { endpoint: "wavespeed.gpt-image-2.edit", body: compact({ ...common, images: refs.map((r) => r.url) }) };
    return { endpoint: "wavespeed.gpt-image-2.text-to-image", body: compact(common) };
  },
};

const fluxKlein: ModelDef = {
  ...COMMON,
  id: "wavespeed-flux-3-klein",
  kind: "image",
  name: "FLUX 3 Klein · WaveSpeed",
  vendor: "Black Forest Labs",
  tagline: `Imagen rápida y liviana, con hasta 3 fotos de referencia. Llega a 2K (sin 4K). ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Liviano"],
  surfaces: ["image"],
  prompt: IMAGE_PROMPT,
  slots: [refsSlot(3)],
  controls: [aspect(withAuto("refs", IMAGE_RATIOS, "1:1"), "auto"), resolution(res("1k", "1.5k", "2k"), "1k")],
  batch: { max: 4, native: false },
  output: "image",
  eta: 20,
  build({ prompt, values, media }: BuildContext) {
    const refs = media.refs ?? [];
    const ratio = values.aspect === "auto" ? undefined : values.aspect;
    const common = { prompt, aspect_ratio: ratio, resolution: values.resolution, output_format: "png" };
    if (refs.length) return { endpoint: "wavespeed.flux-3-klein.edit", body: compact({ ...common, images: refs.map((r) => r.url) }) };
    return { endpoint: "wavespeed.flux-3-klein.text-to-image", body: compact(common) };
  },
};

/* ---------------------------------- audio --------------------------------- */

/** System voices named on the model's page. Their names are English; Spanish is chosen with `language_boost`. */
const VOICES = ["Wise_Woman", "Friendly_Person", "Inspirational_girl", "Deep_Voice_Man", "Calm_Woman", "Casual_Guy", "Lively_Girl", "Patient_Man", "Young_Knight", "Determined_Man", "Lovely_Girl", "Decent_Boy", "Imposing_Manner", "Elegant_Man", "Abbess", "Sweet_Girl_2", "Exuberant_Girl"];
const EMOTIONS = [opt("neutral", "Neutral"), opt("happy", "Alegre"), opt("sad", "Triste"), opt("angry", "Enojado"), opt("fearful", "Temeroso"), opt("surprised", "Sorprendido"), opt("disgusted", "Disgustado")];

const speech: ModelDef = {
  ...COMMON,
  id: "wavespeed-minimax-speech-2.6",
  ownDefault: true,
  kind: "audio",
  name: "MiniMax Speech 2.6 · WaveSpeed",
  vendor: "MiniMax",
  tagline: `Voz en off en español y otros idiomas, hasta 10.000 caracteres. ${NEEDS_KEY}`,
  surfaces: ["speech"],
  prompt: { required: true, maxLength: 5000, label: "Guion", placeholder: "Escribí lo que debe decir la voz." },
  slots: [],
  controls: [
    select("voice", "Voz", VOICES.map((v) => opt(v, v.replace(/_/g, " "))), "Calm_Woman", { display: "menu" }),
    select("language", "Idioma", [opt("Spanish", "Español"), opt("auto", "Automático")], "Spanish", { display: "chips" }),
    select("emotion", "Emoción", EMOTIONS, "neutral", { display: "menu" }),
    slider("speed", "Velocidad", 0.5, 2, 0.1, 1, { unit: "x" }),
  ],
  batch: { max: 1, native: false },
  output: "audio",
  eta: 10,
  build({ prompt, values }: BuildContext) {
    return { endpoint: "wavespeed.minimax-speech-2-6", body: compact({ text: prompt, voice_id: values.voice, speed: Number(values.speed), emotion: values.emotion, language_boost: values.language, format: "mp3" }) };
  },
};

const music: ModelDef = {
  ...COMMON,
  id: "wavespeed-minimax-music-2.5",
  ownDefault: true,
  kind: "music",
  name: "MiniMax Music 2.5 · WaveSpeed",
  vendor: "MiniMax",
  tagline: `Una canción con voces a partir de una letra y un estilo, con un valor fijo por tema. ${NEEDS_KEY}`,
  surfaces: ["music"],
  prompt: { required: true, maxLength: 3000, label: "Letra", placeholder: "La letra que se canta, de 10 a 3.000 caracteres. Una línea por verso." },
  slots: [],
  controls: [text("style", "Estilo", 2000, { placeholder: "Género, ánimo, instrumentos.", hint: "Cómo debe sonar la canción." })],
  batch: { max: 1, native: false },
  output: "audio",
  eta: 90,
  build({ prompt, values }: BuildContext) {
    return { endpoint: "wavespeed.minimax-music-2-5", body: compact({ prompt: String(values.style ?? "").trim() || "Pop moderno, melódico", lyrics: prompt }) };
  },
};

export const moreImageModels: ModelDef[] = [nanoBananaPro, gptImage, fluxKlein, imageUpscaler, backgroundRemover];
export const moreVideoModels: ModelDef[] = [
  geminiOmni,
  geminiOmniReference,
  kling,
  seedance,
  vidu,
  ltx,
  infinitetalk,
  videoUpscaler("wavespeed-video-upscaler", "wavespeed.video-upscaler", "Mejorar video · WaveSpeed", "Versión liviana."),
  videoUpscaler("wavespeed-video-upscaler-pro", "wavespeed.video-upscaler-pro", "Mejorar video Pro · WaveSpeed", "Más calidad de detalle."),
  ...voiceVideoModels,
];
export const moreSpeechModels: ModelDef[] = [speech, ...voiceSpeechModels];
export const moreMusicModels: ModelDef[] = [music, ...voiceMusicModels];
