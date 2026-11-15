/** Video tools: a still (or two) in, a short clip out. */
import type { AppDef } from "../types";
import { app, choice, input, still, text } from "./helpers";

/** Cheap, quick models with start and end frames. Durations are fixed short so a run stays affordable. */
const FRAMES = "veo-3.1-lite";
const ANIMATE = "hailuo-2.3-fast";
const DRAFT = "seedance-1-lite";

export const videoApps: AppDef[] = [
  app({
    id: "animate-photo", name: "Dale vida a una foto", category: "video-tool", badge: "trending",
    pitch: "Movimiento suave y natural a partir de una sola imagen.",
    tags: ["animate", "photo", "motion"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: true },
    inputs: [still("Foto")],
    fields: [text("motion", "Qué se mueve", { placeholder: "El pelo al viento, olas de fondo", maxLength: 200 })],
    template: "Bring the photo to life with subtle, natural motion and a steady camera. {{?motion}}{{motion}}.{{/motion}}",
  }),
  app({
    id: "camera-move", name: "Movimiento de cámara", category: "video-tool",
    pitch: "Sumale un movimiento de cámara cinematográfico a una imagen fija.",
    tags: ["camera", "cinematic", "motion"], modelId: FRAMES, open: ["aspect"], values: { aspect: "16:9", duration: "4", resolution: "720p", audio: false },
    inputs: [still()],
    fields: [choice("move", "Movimiento", [
      { value: "dolly-in", label: "Dolly de acercamiento", prompt: "a slow dolly in towards the subject" },
      { value: "dolly-out", label: "Dolly de alejamiento", prompt: "a slow pull back revealing more of the scene" },
      { value: "orbit", label: "Órbita", prompt: "a smooth half orbit around the subject" },
      { value: "crane-up", label: "Grúa hacia arriba", prompt: "a crane move rising up and over the scene" },
      { value: "pan-left", label: "Paneo a la izquierda", prompt: "a slow pan to the left" },
      { value: "pan-right", label: "Paneo a la derecha", prompt: "a slow pan to the right" },
      { value: "handheld", label: "Cámara en mano", prompt: "a handheld drift with light natural shake" },
      { value: "whip", label: "Paneo rápido", prompt: "a fast whip pan with motion blur" },
      { value: "rack", label: "Cambio de foco", prompt: "a rack focus from foreground to the subject" },
      { value: "fpv", label: "Picada de dron", prompt: "an FPV drone dive through the scene" },
    ])],
    template: "Starting from the image, the camera performs {{move}}. The scene itself stays mostly still and true to the image.",
  }),
  app({
    id: "frame-to-frame", name: "De cuadro a cuadro", category: "video-tool",
    pitch: "Animá el recorrido entre un primer cuadro y un último cuadro.",
    tags: ["transition", "keyframes", "morph"], modelId: FRAMES, open: ["aspect"], values: { aspect: "16:9", duration: "4", resolution: "720p", audio: false },
    inputs: [input("first", "Primer cuadro", "start"), input("last", "Último cuadro", "end")],
    fields: [text("how", "Cómo llega", { placeholder: "La flor florece mientras la cámara sube", maxLength: 240 })],
    template: "A smooth, continuous shot that starts on the first frame and ends exactly on the last frame. {{?how}}{{how}}.{{/how}}",
  }),
  app({
    id: "product-spin", name: "Producto girando", category: "video-tool",
    pitch: "Un giro limpio de 360 grados de tu producto.",
    tags: ["product", "ads", "ecommerce"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: false },
    inputs: [still("Foto del producto")],
    fields: [choice("backdrop", "Fondo", [
      { value: "keep-as-is", label: "El de la foto", prompt: "the one from the photo" },
      { value: "white-studio", label: "Estudio blanco", prompt: "plain white studio" },
      { value: "black-studio", label: "Estudio negro", prompt: "plain black studio" },
      { value: "soft-gradient", label: "Degradé suave", prompt: "a soft colour gradient" },
    ])],
    template: "The product turns slowly through a full 360-degree rotation on a turntable, studio lighting, backdrop: {{backdrop}}. Keep the product's shape and label exact.",
  }),
  app({
    id: "talking-photo", name: "Foto que habla", category: "video-tool",
    pitch: "Un retrato que dice tu guion.",
    tags: ["avatar", "talking", "voice"], modelId: "heygen-avatar-iv", open: ["aspect"], values: { aspect: "9:16", duration: 5, resolution: "720p" },
    inputs: [input("portrait", "Retrato", "portrait", { hint: "Una sola cara, mirando a la cámara." }), input("voice", "Tu voz", "voice", { min: 0, hint: "Opcional. Sincronizá los labios con esta grabación." })],
    fields: [text("script", "Guion", { required: true, placeholder: "¡Hola! Esto es lo nuevo de la semana...", maxLength: 600 })],
    template: "{{script}}",
  }),
  app({
    id: "reveal", name: "Gran revelación", category: "video-tool",
    pitch: "Empezá cerca de un detalle y alejate para revelar toda la escena.",
    tags: ["camera", "reveal", "cinematic"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: true },
    inputs: [still()],
    fields: [text("world", "Qué se revela", { placeholder: "Una ciudad enorme entre las nubes", maxLength: 200 })],
    template: "Start in a tight close-up of the image and pull the camera far back in one continuous move to reveal the wider world around it{{?world}}: {{world}}{{/world}}.",
  }),
  app({
    id: "time-lapse", name: "Time-lapse", category: "video-tool",
    pitch: "Mirá cómo pasan las horas o las estaciones sobre una escena fija.",
    tags: ["time", "sky", "landscape"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: true },
    inputs: [still()],
    fields: [choice("span", "Paso del tiempo", [
      { value: "day", label: "De día a noche", prompt: "a day turning into night, clouds racing, lights coming on" },
      { value: "clouds", label: "Nubes", prompt: "fast clouds and shifting shadows" },
      { value: "seasons", label: "Estaciones", prompt: "the seasons passing from summer to winter" },
      { value: "stars", label: "Estelas de estrellas", prompt: "a night sky with turning stars" },
    ])],
    template: "A locked-off time-lapse of the scene in the image showing {{span}}.",
  }),
  app({
    id: "weather", name: "Cambiar el clima", category: "video-tool",
    pitch: "Hacé que llueva, nieve o haya tormenta en tu foto.",
    tags: ["weather", "atmosphere", "motion"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: true },
    inputs: [still()],
    fields: [choice("weather", "Clima", [{ value: "rain", label: "Lluvia" }, { value: "snow", label: "Nieve" }, { value: "thunderstorm", label: "Tormenta eléctrica" }, { value: "fog-rolling-in", label: "Niebla que entra" }, { value: "falling-leaves", label: "Hojas cayendo" }])],
    template: "The scene from the image comes alive as {{weather}} begins, with realistic motion. The camera stays steady.",
  }),
  app({
    id: "aerial", name: "Sobrevuelo aéreo", category: "video-tool",
    pitch: "Volá un dron sobre una foto de paisaje.",
    tags: ["drone", "landscape", "camera"], modelId: DRAFT, open: ["aspect"], values: { aspect: "16:9", duration: 5, resolution: "720p" },
    inputs: [still("Paisaje")],
    template: "A smooth aerial drone flyover moving forward over the landscape in the image, gentle altitude change, cinematic.",
  }),
  app({
    id: "product-ad", name: "Aviso de producto", category: "video-tool", badge: "new", added: "2026-11-08",
    pitch: "Un aviso corto y con impacto a partir de una foto del producto.",
    tags: ["product", "ads", "marketing"], modelId: ANIMATE, values: { duration: "6", resolution: "768P", enhance: true },
    inputs: [still("Foto del producto")],
    fields: [
      choice("energy", "Ritmo", [{ value: "calm-and-premium", label: "Calmo y premium" }, { value: "bold-and-fast", label: "Audaz y rápido" }, { value: "playful", label: "Juguetón" }]),
      text("idea", "Idea", { placeholder: "Cubitos de hielo cayendo alrededor de la botella", maxLength: 200 }),
    ],
    template: "A commercial shot of the product in the image, {{energy}} pacing, dynamic lighting. {{?idea}}{{idea}}.{{/idea}} The product stays sharp and true to the photo.",
  }),
  app({
    id: "cinemagraph", name: "Cinemagraph", category: "video-tool",
    pitch: "Solo una cosa se mueve; todo lo demás queda congelado.",
    tags: ["loop", "subtle", "photo"], modelId: DRAFT, open: ["aspect"], values: { aspect: "16:9", duration: 5, resolution: "720p" },
    inputs: [still()],
    fields: [text("moving", "Qué se mueve", { required: true, placeholder: "Vapor que sale de la taza", maxLength: 160 })],
    template: "A cinemagraph: only {{moving}} moves, everything else in the image stays completely still. Locked-off camera.",
  }),
  app({
    id: "story-short", name: "Historia corta", category: "video-tool",
    pitch: "Un clip corto a partir de una idea de una línea, sin necesidad de imagen.",
    tags: ["text to video", "story", "idea"], modelId: DRAFT, open: ["aspect"], values: { aspect: "16:9", duration: 5, resolution: "720p" },
    fields: [
      text("idea", "Idea", { required: true, placeholder: "Un farero encuentra una botella que brilla", maxLength: 300 }),
      choice("look", "Aspecto", [{ value: "cinematic-film", label: "Cine" }, { value: "animated-feature", label: "Animación de cine" }, { value: "documentary", label: "Documental" }, { value: "vintage-8mm", label: "8 mm vintage" }]),
    ],
    template: "{{look}} style. {{idea}}.",
  }),
];
