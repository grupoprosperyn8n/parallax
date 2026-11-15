/** Templates: fill in a few words and get a finished piece (poster, thumbnail, card, jingle). */
import type { AppDef } from "../types";
import { app, choice, colour, input, text } from "./helpers";

const LAYOUT = "gpt-image-2.5-flare";

export const templateApps: AppDef[] = [
  app({
    id: "event-poster", name: "Póster de evento", category: "template",
    pitch: "Un póster terminado con tu título y fecha, bien rotulado.",
    tags: ["poster", "text", "design"], modelId: LAYOUT, values: { aspect: "2:3", quality: "medium", background: "auto" },
    fields: [
      text("title", "Título", { required: true, placeholder: "Feria nocturna", maxLength: 60 }),
      text("details", "Fecha y lugar", { placeholder: "Sáb 14 de junio · Plaza del Puerto", maxLength: 80 }),
      choice("style", "Estilo", [{ value: "swiss-grid", label: "Grilla suiza" }, { value: "retro-risograph", label: "Risografía retro" }, { value: "art-nouveau", label: "Art nouveau" }, { value: "neon-nightlife", label: "Neón nocturno" }, { value: "hand-drawn", label: "Dibujado a mano" }]),
      colour("main", "Color principal", "#e4572e"),
    ],
    template: "A {{style}} event poster. Large headline text reading \"{{title}}\". {{?details}}Smaller text reading \"{{details}}\".{{/details}} Main colour {{main}}. Clean, legible lettering.",
  }),
  app({
    id: "thumbnail", name: "Miniatura de video", category: "template", badge: "trending",
    pitch: "Una miniatura con fuerza, con título y, si querés, tu cara.",
    tags: ["youtube", "text", "social"], modelId: LAYOUT, values: { aspect: "16:9", quality: "medium", background: "auto" },
    inputs: [input("face", "Tu foto", "refs", { min: 0, hint: "Opcional. Ponete en la miniatura." })],
    fields: [
      text("headline", "Título", { required: true, placeholder: "Lo probé durante 30 días", maxLength: 50 }),
      text("topic", "Tema", { placeholder: "Duchas frías", maxLength: 80 }),
    ],
    template: "A high-contrast video thumbnail with large bold text reading \"{{headline}}\". {{?topic}}Topic: {{topic}}.{{/topic}} If a reference photo is given, feature that person with an expressive face.",
  }),
  app({
    id: "greeting-card", name: "Tarjeta de saludo", category: "template",
    pitch: "Una tarjeta para cualquier ocasión, con tu propio mensaje.",
    tags: ["card", "occasion", "text"], modelId: LAYOUT, values: { aspect: "3:4", quality: "medium", background: "auto" },
    fields: [
      choice("occasion", "Ocasión", [{ value: "birthday", label: "Cumpleaños" }, { value: "thank-you", label: "Agradecimiento" }, { value: "wedding", label: "Casamiento" }, { value: "new-baby", label: "Nacimiento" }, { value: "holidays", label: "Fiestas" }, { value: "get-well", label: "Pronta recuperación" }]),
      text("message", "Mensaje", { required: true, placeholder: "¡Feliz cumpleaños, Sam!", maxLength: 80 }),
      choice("style", "Estilo", [{ value: "watercolour-florals", label: "Flores en acuarela" }, { value: "minimal-line-art", label: "Línea minimalista" }, { value: "playful-cartoon", label: "Caricatura divertida" }, { value: "gold-foil", label: "Laminado dorado" }]),
    ],
    template: "A {{occasion}} greeting card front, {{style}} style, with the lettering \"{{message}}\" clearly written.",
  }),
  app({
    id: "sticker-pack", name: "Pack de stickers", category: "template",
    pitch: "Seis stickers expresivos de tu personaje en una sola hoja.",
    tags: ["sticker", "character", "emoji"], modelId: "nano-banana-2", values: { aspect: "1:1", resolution: "1K" },
    inputs: [input("photo", "Personaje", "refs", { hint: "Vos, tu mascota o un personaje dibujado." })],
    fields: [choice("style", "Estilo", [{ value: "cartoon", label: "Caricatura" }, { value: "chibi", label: "Chibi" }, { value: "flat-vector", label: "Vector plano" }]), colour("outline", "Color del contorno", "#ffffff")],
    template: "A sheet of six die-cut stickers of the character in the reference image, {{style}} style, each with a different expression (happy, laughing, surprised, sad, angry, love), thick {{outline}} outline, plain background.",
  }),
  app({
    id: "comic-strip", name: "Tira cómica", category: "template",
    pitch: "Una tira de cuatro viñetas a partir de una historia de una línea.",
    tags: ["comic", "story", "text"], modelId: LAYOUT, values: { aspect: "1:1", quality: "medium", background: "auto" },
    fields: [
      text("story", "Historia", { required: true, placeholder: "Un gato intenta atrapar la luna", maxLength: 240 }),
      choice("style", "Estilo", [{ value: "newspaper-strip", label: "Tira de diario" }, { value: "manga", label: "Manga" }, { value: "graphic-novel", label: "Novela gráfica" }, { value: "children-s-book", label: "Libro infantil" }]),
    ],
    template: "A four-panel {{style}} comic strip with speech bubbles telling this story: {{story}}.",
  }),
  app({
    id: "seamless-pattern", name: "Patrón sin costuras", category: "template",
    pitch: "Un patrón que se repite, para tela, papel de regalo o empapelado.",
    tags: ["pattern", "textile", "design"], modelId: "flux-schnell", values: { aspect: "1:1" },
    fields: [
      text("motif", "Motivo", { required: true, placeholder: "Limones y hojas", maxLength: 120 }),
      colour("ground", "Color de fondo", "#f5efe0"),
      colour("ink", "Color principal", "#2f5d50"),
    ],
    template: "A seamless repeating tile pattern of {{motif}}, flat illustration, {{ink}} motifs on a {{ground}} background, even spacing, no text.",
  }),
  app({
    id: "tattoo-idea", name: "Idea de tatuaje", category: "template",
    pitch: "Diseños de tatuaje tipo flash a partir de unas pocas palabras.",
    tags: ["tattoo", "design", "line art"], modelId: "flux-schnell", values: { aspect: "1:1" },
    fields: [
      text("subject", "Motivo", { required: true, placeholder: "Una golondrina que lleva una llave", maxLength: 120 }),
      choice("style", "Estilo", [{ value: "fine-line", label: "Línea fina" }, { value: "old-school", label: "Old school" }, { value: "blackwork", label: "Blackwork" }, { value: "japanese", label: "Japonés" }, { value: "dotwork", label: "Puntillismo" }]),
    ],
    template: "A {{style}} tattoo flash design of {{subject}}, clean black lines on white paper, no skin.",
  }),
  app({
    id: "shop-listing", name: "Set para tienda online", category: "template", badge: "new", added: "2026-11-10",
    pitch: "Una foto cuadrada y limpia de catálogo, con el producto sobre blanco.",
    tags: ["product", "ecommerce", "white background"], modelId: "nano-banana-2", values: { aspect: "1:1", resolution: "1K" },
    inputs: [input("product", "Foto del producto", "refs")],
    fields: [choice("view", "Vista", [{ value: "front", label: "Frente" }, { value: "three-quarter", label: "Tres cuartos" }, { value: "top-down", label: "Desde arriba" }, { value: "detail-close-up", label: "Detalle de cerca" }])],
    template: "A clean e-commerce catalogue photo of the product from the reference image on a pure white background, {{view}} view, soft even light and a light contact shadow.",
  }),
  app({
    id: "jingle", name: "Cortina musical", category: "template",
    pitch: "Un corte instrumental corto para una apertura o un aviso.",
    tags: ["music", "audio", "intro"], modelId: "lyria-3-clip", values: { instrumental: true },
    fields: [
      choice("genre", "Género", [{ value: "upbeat-pop", label: "Pop alegre" }, { value: "lo-fi", label: "Lo-fi" }, { value: "orchestral", label: "Orquestal" }, { value: "synthwave", label: "Synthwave" }, { value: "acoustic-folk", label: "Folk acústico" }]),
      text("mood", "Clima", { placeholder: "Luminoso y esperanzador", maxLength: 80 }),
    ],
    template: "A short {{genre}} jingle for a show intro. {{?mood}}Mood: {{mood}}.{{/mood}}",
  }),
  app({
    id: "voiceover", name: "Locución", category: "template",
    pitch: "Leé tu guion en voz alta con una voz de locutor clara.",
    tags: ["voice", "audio", "narration"], modelId: "minimax-speech-2.8-turbo", open: ["voice", "speed"], values: { emotion: "auto", pitch: 0 },
    fields: [text("script", "Guion", { required: true, default: "Bienvenidos al show.", placeholder: "Bienvenidos al show.", maxLength: 1000 })],
    template: "{{script}}",
  }),
];
