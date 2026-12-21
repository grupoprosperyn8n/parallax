/**
 * WaveSpeed voice, lip-sync and sound models on the member's own key. Every endpoint, field and range was
 * read on 2026-12-20 from the model's `/llms.txt`; a control the page does not list is not offered.
 *
 *   https://wavespeed.ai/models/elevenlabs/eleven-v3/timing  (text, voice_id, stability; timestamps are not described)
 *   https://wavespeed.ai/models/elevenlabs/eleven-v4  and  /eleven-v4-turbo  (text, voice_id, stability, similarity)
 *   https://wavespeed.ai/models/sync/react-1  (video .mp4, audio .wav, emotion, model_mode)
 *   https://wavespeed.ai/models/sync/lipsync-3  and  /lipsync-3/avatar  (video or image, audio)
 *   https://wavespeed.ai/models/kwaivgi/kling-lipsync/audio-to-video  (video 2-10 s, audio up to 5 MB)
 *   https://wavespeed.ai/models/elevenlabs/music  and  /sound-effects-v3
 * The price rules are in `wavespeed-prices.ts`.
 */
import { compact, opt, select, slider, text, toggle } from "./helpers";
import type { CatalogEndpoint } from "./quote";
import type { BuildContext, ModelDef } from "./types";
import { NEEDS_KEY, endpoint } from "./wavespeed-kit";

export const voiceEndpoints: Record<string, CatalogEndpoint> = Object.fromEntries([
  endpoint("wavespeed.elevenlabs-v3-timing", "WaveSpeed: ElevenLabs v3 with timings", "/api/v3/elevenlabs/eleven-v3/timing"),
  endpoint("wavespeed.elevenlabs-v4", "WaveSpeed: ElevenLabs v4", "/api/v3/elevenlabs/eleven-v4"),
  endpoint("wavespeed.elevenlabs-v4-turbo", "WaveSpeed: ElevenLabs v4 Turbo", "/api/v3/elevenlabs/eleven-v4-turbo"),
  endpoint("wavespeed.sync-react-1", "WaveSpeed: Sync React-1", "/api/v3/sync/react-1"),
  endpoint("wavespeed.sync-lipsync-3", "WaveSpeed: Sync Lipsync 3", "/api/v3/sync/lipsync-3"),
  endpoint("wavespeed.sync-lipsync-3-avatar", "WaveSpeed: Sync Lipsync 3 Avatar", "/api/v3/sync/lipsync-3/avatar"),
  endpoint("wavespeed.kling-lipsync-audio-to-video", "WaveSpeed: Kling Lipsync audio to video", "/api/v3/kwaivgi/kling-lipsync/audio-to-video"),
  endpoint("wavespeed.elevenlabs-music", "WaveSpeed: ElevenLabs Music", "/api/v3/elevenlabs/music"),
  endpoint("wavespeed.elevenlabs-sound-effects-v3", "WaveSpeed: ElevenLabs Sound Effects v3", "/api/v3/elevenlabs/sound-effects-v3"),
]);

const COMMON = { badges: ["WaveSpeed"] as string[], status: "available", requires: "wavespeed" } as const;

/** Preset voice names the task lists. Any other ElevenLabs voice id goes in the box below the menu. */
const VOICES = ["Alicia", "Aria", "Callum", "Charlotte", "Adam", "Bella"];
const voiceControls = () => [
  select("voice", "Voz", VOICES.map((v) => opt(v)), "Alicia", { display: "menu" }),
  text("voice_id", "ID de voz de ElevenLabs", 100, { placeholder: "Opcional: pegá el ID de cualquier voz de ElevenLabs.", hint: "Si lo completás, se usa en lugar de la voz del menú.", advanced: true }),
];
/** The id typed by the member wins over the menu. */
const voiceOf = (values: BuildContext["values"]) => String(values.voice_id ?? "").trim() || String(values.voice);

const SCRIPT = (maxLength: number, placeholder: string) => ({ required: true, maxLength, label: "Guion", placeholder });

const tts = (def: { id: string; ep: string; name: string; tagline: string; maxLength: number; placeholder: string; similarity: boolean; eta: number; extra?: string[] }): ModelDef => ({
  ...COMMON,
  id: def.id,
  kind: "audio",
  name: def.name,
  vendor: "ElevenLabs",
  tagline: `${def.tagline} ${NEEDS_KEY}`,
  badges: ["WaveSpeed", ...(def.extra ?? [])],
  surfaces: ["speech"],
  prompt: SCRIPT(def.maxLength, def.placeholder),
  slots: [],
  controls: [
    ...voiceControls(),
    slider("stability", "Estabilidad", 0, 1, 0.05, 0.5, { hint: "Más bajo es más expresivo; más alto, más parejo." }),
    ...(def.similarity ? [slider("similarity", "Parecido a la voz", 0, 1, 0.05, 0.75, { advanced: true })] : []),
  ],
  batch: { max: 1, native: false },
  output: "audio",
  eta: def.eta,
  build({ prompt, values }: BuildContext) {
    return {
      endpoint: def.ep,
      body: compact({ text: prompt, voice_id: voiceOf(values), stability: Number(values.stability), similarity: def.similarity ? Number(values.similarity) : undefined }),
    };
  },
});

const speechModels: ModelDef[] = [
  tts({
    id: "wavespeed-elevenlabs-v3-timing",
    ep: "wavespeed.elevenlabs-v3-timing",
    name: "ElevenLabs v3 · voz con tiempos (WaveSpeed)",
    tagline: "Voz en off de hasta 5.000 caracteres, con pausas ([pause], [short pause], [long pause]) y los tiempos de cada letra para subtitular palabra por palabra.",
    maxLength: 5000,
    placeholder: "Escribí lo que debe decir la voz. Usá [pause], [short pause] o [long pause] para las pausas.",
    similarity: false,
    eta: 15,
    extra: ["Tiempos"],
  }),
  tts({
    id: "wavespeed-elevenlabs-v4",
    ep: "wavespeed.elevenlabs-v4",
    name: "ElevenLabs v4 · voz (WaveSpeed)",
    tagline: "Voz en off de hasta 10.000 caracteres, con etiquetas de tono como [whispering] o [laughing].",
    maxLength: 10000,
    placeholder: "Escribí lo que debe decir la voz. Podés usar etiquetas como [whispering] o [laughing].",
    similarity: true,
    eta: 15,
  }),
  tts({
    id: "wavespeed-elevenlabs-v4-turbo",
    ep: "wavespeed.elevenlabs-v4-turbo",
    name: "ElevenLabs v4 Turbo · voz (WaveSpeed)",
    tagline: "La misma voz v4, más rápida y a la mitad del valor.",
    maxLength: 10000,
    placeholder: "Escribí lo que debe decir la voz. Podés usar etiquetas como [whispering] o [laughing].",
    similarity: true,
    eta: 8,
    extra: ["Rápido"],
  }),
];

/* -------------------------------- lip-sync -------------------------------- */

const VIDEO_IN = (hint: string) => ({ id: "video", label: "Video", hint, accept: ["video" as const], min: 1, max: 1 });
const VOICE_IN = (hint: string) => ({ id: "voice", label: "Voz", hint, accept: ["audio" as const], min: 1, max: 1 });
const NO_PROMPT = null;

const react1: ModelDef = {
  ...COMMON,
  id: "wavespeed-sync-react-1",
  kind: "video",
  name: "Sync React-1 · labios y emoción (WaveSpeed)",
  vendor: "Sync",
  tagline: `Cambia la boca, la cara o la cabeza de un video para que diga tu audio, con la emoción que elijas. Hasta 15 segundos. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Lip sync"],
  surfaces: ["video", "avatar"],
  prompt: NO_PROMPT,
  slots: [VIDEO_IN("Un video .mp4 de la persona."), VOICE_IN("El audio .wav que debe decir (hasta 15 segundos).")],
  controls: [
    select("emotion", "Emoción", [opt("neutral", "Neutral"), opt("happy", "Alegre"), opt("sad", "Triste"), opt("angry", "Enojado"), opt("disgusted", "Disgustado"), opt("surprised", "Sorprendido")], "neutral", { display: "menu" }),
    select("model_mode", "Qué mueve", [opt("lips", "Solo labios"), opt("face", "Cara"), opt("head", "Cabeza", { hint: "Suma un movimiento natural de cabeza." })], "face"),
  ],
  batch: { max: 1, native: false },
  output: "video",
  eta: 120,
  build({ values, media }: BuildContext) {
    return { endpoint: "wavespeed.sync-react-1", body: compact({ video: media.video?.[0]?.url, audio: media.voice?.[0]?.url, emotion: values.emotion, model_mode: values.model_mode }) };
  },
};

const lipsync3: ModelDef = {
  ...COMMON,
  id: "wavespeed-sync-lipsync-3",
  kind: "video",
  name: "Sync Lipsync 3 · video con voz (WaveSpeed)",
  vendor: "Sync",
  tagline: `Ajusta los labios de un video a tu audio. El gasto depende de lo que dure el audio. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Lip sync"],
  surfaces: ["video", "avatar"],
  prompt: NO_PROMPT,
  slots: [VIDEO_IN("El video de la persona."), VOICE_IN("El audio que debe decir.")],
  controls: [],
  batch: { max: 1, native: false },
  output: "video",
  eta: 120,
  build({ media }: BuildContext) {
    return { endpoint: "wavespeed.sync-lipsync-3", body: compact({ video: media.video?.[0]?.url, audio: media.voice?.[0]?.url }) };
  },
};

const lipsync3Avatar: ModelDef = {
  ...COMMON,
  id: "wavespeed-sync-lipsync-3-avatar",
  kind: "video",
  name: "Sync Lipsync 3 · foto que habla (WaveSpeed)",
  vendor: "Sync",
  tagline: `Hace hablar una foto con tu audio; el video dura lo que el audio. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Lip sync"],
  surfaces: ["video", "avatar"],
  prompt: NO_PROMPT,
  slots: [
    { id: "portrait", label: "Retrato", hint: "Una foto nítida de una sola cara (JPEG, PNG o WebP).", accept: ["image"], min: 1, max: 1 },
    VOICE_IN("El audio que dice la persona."),
  ],
  controls: [],
  batch: { max: 1, native: false },
  output: "video",
  eta: 120,
  build({ media }: BuildContext) {
    return { endpoint: "wavespeed.sync-lipsync-3-avatar", body: compact({ image: media.portrait?.[0]?.url, audio: media.voice?.[0]?.url }) };
  },
};

const klingLipsync: ModelDef = {
  ...COMMON,
  id: "wavespeed-kling-lipsync",
  kind: "video",
  name: "Kling Lipsync · video con voz (WaveSpeed)",
  vendor: "Kuaishou",
  tagline: `Ajusta los labios de un video de 2 a 10 segundos (720p o 1080p) a tu audio de hasta 5 MB. ${NEEDS_KEY}`,
  badges: ["WaveSpeed", "Lip sync"],
  surfaces: ["video", "avatar"],
  prompt: NO_PROMPT,
  slots: [VIDEO_IN("Un video .mp4 o .mov de 2 a 10 segundos."), VOICE_IN("Un audio .mp3, .wav, .m4a o .aac de hasta 5 MB.")],
  controls: [],
  batch: { max: 1, native: false },
  output: "video",
  eta: 120,
  build({ media }: BuildContext) {
    return { endpoint: "wavespeed.kling-lipsync-audio-to-video", body: compact({ video: media.video?.[0]?.url, audio: media.voice?.[0]?.url }) };
  },
};

/* ---------------------------------- sound --------------------------------- */

const elevenMusic: ModelDef = {
  ...COMMON,
  id: "wavespeed-elevenlabs-music",
  kind: "music",
  name: "ElevenLabs Music · instrumental (WaveSpeed)",
  vendor: "ElevenLabs",
  tagline: `Música de 5 segundos a 5 minutos, por defecto sin voces. El gasto depende de la duración. ${NEEDS_KEY}`,
  surfaces: ["music"],
  prompt: { required: true, maxLength: 2000, label: "Describí la pista", placeholder: "Género, clima, instrumentos, tempo." },
  slots: [],
  controls: [
    { type: "slider", id: "duration", label: "Duración", min: 5, max: 300, step: 1, default: 10, unit: "s" },
    toggle("instrumental", "Instrumental", true, { hint: "Sin voces." }),
  ],
  batch: { max: 1, native: false },
  output: "audio",
  eta: 45,
  build({ prompt, values }: BuildContext) {
    return { endpoint: "wavespeed.elevenlabs-music", body: { prompt, music_length_ms: Math.round(Number(values.duration) * 1000), force_instrumental: Boolean(values.instrumental) } };
  },
};

const soundEffects: ModelDef = {
  ...COMMON,
  id: "wavespeed-elevenlabs-sound-effects-v3",
  kind: "music",
  name: "ElevenLabs Efectos de sonido v3 (WaveSpeed)",
  vendor: "ElevenLabs",
  tagline: `Efectos y golpes de sonido de 0,5 a 30 segundos, por ejemplo el impacto de una escena. ${NEEDS_KEY}`,
  surfaces: ["music"],
  prompt: { required: true, maxLength: 1000, label: "Describí el sonido", placeholder: "El sonido, el lugar y el orden de lo que pasa." },
  slots: [],
  controls: [
    { type: "slider", id: "duration", label: "Duración", min: 0.5, max: 30, step: 0.5, default: 5, unit: "s" },
    toggle("loop", "Repetible", false, { hint: "Un sonido pensado para repetirse sin corte." }),
    slider("prompt_influence", "Fidelidad al texto", 0, 1, 0.05, 0.3, { advanced: true, hint: "Más alto sigue mejor el texto y varía menos." }),
  ],
  batch: { max: 1, native: false },
  output: "audio",
  eta: 15,
  build({ prompt, values }: BuildContext) {
    return { endpoint: "wavespeed.elevenlabs-sound-effects-v3", body: { prompt, duration: Number(values.duration), loop: Boolean(values.loop), prompt_influence: Number(values.prompt_influence) } };
  },
};

export const voiceSpeechModels: ModelDef[] = speechModels;
export const voiceVideoModels: ModelDef[] = [react1, lipsync3, lipsync3Avatar, klingLipsync];
export const voiceMusicModels: ModelDef[] = [elevenMusic, soundEffects];
