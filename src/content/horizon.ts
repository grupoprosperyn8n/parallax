/**
 * Horizon (the long-form video studio that is not open yet) and the Guide: every word and list
 * on those two pages. Layout and style come from the design; the words are Parallax's.
 * Keep each line about as long as the one it replaces so the layout holds.
 */
import { brand } from "@/config/brand";
import { routes } from "@/content/site";

export const horizonCopy = {
  meta: {
    title: "Horizon",
    description: "Horizon está en camino: video de formato largo a partir de una sola consigna.",
  },

  hero: {
    art: "horizon/hero",
    badges: ["Una consigna", "Una película entera"],
    title: `${brand.name} Horizon llega pronto`,
    lead: "Video de formato largo a partir de una consigna. Escribí la historia una vez y mirá cómo se reproduce.",
    leadStrong: "Enterate primero cuando abra.",
    secondary: { label: "Hacé un clip corto hoy", href: routes.video },
  },

  /** The waitlist button. There is no waitlist route: it turns on the product-news notice. */
  news: {
    cta: "Recibir novedades",
    working: "Guardando…",
    on: "Te enterás primero",
    onHint: "Las novedades del producto están activadas. Podés desactivarlas cuando quieras en la configuración.",
    turnOff: "Desactivar",
    guestHint: "Creá una cuenta gratis así sabemos a dónde mandarte las novedades.",
    signedOutHint: "Iniciá sesión o creá una cuenta gratis para recibir las novedades.",
    retry: "Intentá de nuevo",
  },

  /** The tabbed strip under the hero: five steps from brief to film. */
  steps: {
    label: "De la consigna a la película",
    slideOf: (n: number, total: number) => `Diapositiva ${n} de ${total}`,
    start: 2,
    items: [
      { id: "brief", tab: "Consigna", lead: "Primero la consigna.", text: "Contá de qué se trata la película, quiénes están y qué sensación tiene que dejar." },
      { id: "script", tab: "Guion", lead: "Después el guion.", text: "Leé las escenas y los diálogos, y cambiá lo que quieras antes de que se genere un solo cuadro." },
      { id: "scenes", tab: "Escenas", lead: "Escenas en orden.", text: "Cada escena se planifica plano por plano, con el mismo elenco y los mismos lugares de punta a punta." },
      { id: "sound", tab: "Sonido", lead: "Sonido a la altura.", text: "Voces, música y ambiente se apoyan sobre la imagen a medida que se edita." },
      { id: "cut", tab: "Montaje", lead: "Un solo montaje final.", text: "Mirá la película completa, recortá lo que quieras y guardala en tu biblioteca." },
    ],
  },

  /** The full-width picture with the swatch chips. */
  look: {
    title: ["Una sola estética", "para cada escena"],
    label: "Estética de la película",
    items: [
      { id: "day", label: "Día", swatch: "#7EC8F2" },
      { id: "warm", label: "Cálido", swatch: "#D9CDB8" },
      { id: "dusk", label: "Atardecer", swatch: "#B5523B" },
      { id: "faded", label: "Deslavado", swatch: "#6B6B3A" },
      { id: "night", label: "Noche", swatch: "#1A1A1A" },
    ],
  },

  closer: {
    eyebrow: "De cerca",
    title: ["Entra una consigna,", "sale una película"],
    rows: [
      {
        id: "plan",
        title: ["Se planifica mientras lo contás"],
        text: "Sin línea de tiempo que armar. Horizon convierte tu consigna en escenas que podés leer y cambiar.",
        stages: ["Consigna", "Estructura", "Planos", "Final"],
      },
      {
        id: "cast",
        title: ["El mismo elenco,", "en cada escena"],
        text: "Caras, ropa y lugares se mantienen iguales desde el primer plano hasta el último.",
        compare: { label: "Compará la primera y la última escena", first: "Primera escena", last: "Última escena" },
      },
      {
        id: "pace",
        title: ["Con el ritmo de un montaje"],
        text: "Los planos se cortan según la historia y la música, no con una duración fija para todos.",
      },
      {
        id: "change",
        title: ["Cambiá una escena,", "el resto queda igual"],
        text: "Reescribí una sola escena y todas las demás quedan exactamente como estaban.",
      },
    ],
  },

  get: {
    title: "Qué te llevás",
    sub: "Para qué se está construyendo Horizon",
    big: "Minutos, no segundos",
    bigText: "Una película con principio, desarrollo y final, hecha a partir de una sola consigna.",
    listTitle: "Previsto para la primera versión",
    list: [
      "Un guion que podés leer y editar",
      "Una lista de planos para cada escena",
      "Un elenco que se mantiene igual",
      "Voces, música y subtítulos",
      "La película terminada en tu biblioteca",
    ],
    note: "Los planes pueden cambiar antes del lanzamiento. Todavía no hay fecha.",
    today: { label: "Mientras tanto, hacé planos en Video", href: routes.video },
  },
} as const;

export const guideCopy = {
  meta: {
    title: "Guía",
    description: `Cómo funciona ${brand.name}: créditos, estudios y cómo escribir prompts.`,
  },
  eyebrow: "Guía",
  title: `Cómo funciona ${brand.name}`,
  lead: "Créditos, estudios y prompts, en unos dos minutos.",
  nav: [
    { id: "credits", label: "Créditos" },
    { id: "studios", label: "Estudios" },
    { id: "prompts", label: "Prompts" },
  ],
  credits: {
    title: "Cómo funcionan los créditos",
    lead: "Cada generación cuesta créditos. Ves el precio en el botón Generar antes de presionarlo.",
    facts: {
      signup: "créditos al crear una cuenta gratis",
      guest: "créditos para probar sin cuenta",
      value: "es lo que vale un crédito",
      batch: "resultados como máximo por cada vez que tocás Generar",
    },
    rules: [
      "Los créditos se retienen cuando arranca un trabajo y se cobran solo cuando sale bien.",
      "Un trabajo que falla no cuesta nada: la retención se devuelve.",
      "Si un modelo devuelve menos resultados, o cuesta menos de lo cotizado, la diferencia vuelve.",
      "Eliminar un trabajo terminado no devuelve sus créditos.",
    ],
    plansTitle: "Créditos por mes según el plan",
    perMonth: "por mes",
    concurrent: (n: number) => `${n} trabajos a la vez`,
    pricing: { label: "Ver planes", href: routes.pricing },
    balanceLabel: "Tu saldo",
    signedOut: "Creá una cuenta gratis para recibir tus créditos iniciales.",
    join: "Crear cuenta",
  },
  studios: {
    title: "Qué hace cada estudio",
    open: "Abrir",
    items: [
      { id: "image", href: routes.image, name: "Imagen", text: "Imágenes fijas a partir de un prompt, con referencias de caras, productos y estilo." },
      { id: "video", href: routes.video, name: "Video", text: "Planos cortos a partir de texto, una imagen inicial o un clip de referencia." },
      { id: "audio", href: routes.audio, name: "Audio", text: "Voces a partir de un guion y música a partir de una descripción breve." },
      { id: "cinema", href: routes.cinema, name: "Estudio de Cine", text: "Cámara, lente y movimiento elegidos como en un set real." },
      { id: "remix", href: routes.remix, name: "Remix", text: "Partí de algo que te guste y cambialo a tu manera." },
      { id: "apps", href: routes.apps, name: "Apps", text: "Herramientas de un clic construidas sobre los modelos para tareas habituales." },
      { id: "library", href: routes.library, name: "Biblioteca", text: "Todo lo que hiciste, en carpetas, listo para descargar." },
      { id: "mcp", href: routes.mcp, name: "MCP", text: "Usá el estudio desde tu propio asistente o tus herramientas." },
      { id: "horizon", href: routes.horizon, name: "Horizon", text: "Video de formato largo a partir de una consigna. Todavía no está abierto.", soon: "Pronto" },
    ],
  },
  prompts: {
    title: "Cómo escribir mejores prompts",
    tips: [
      { title: "Empezá por el sujeto", text: "Decí primero quién o qué está en la imagen, y después dónde está." },
      { title: "Nombrá la luz", text: "Luz suave de mañana, sol duro del mediodía o neón de noche: todo cambia." },
      { title: "Elegí una cámara", text: "Primer plano, plano general o picado le dicen al modelo cómo encuadrar." },
      { title: "Sumá una palabra de estilo", text: "Foto analógica, acuarela o plastilina. Un estilo claro le gana a cinco mezclados." },
      { title: "Para video, decí qué se mueve", text: "Describí el movimiento y la cámara: ella gira, la cámara se acerca." },
      { title: "Cambiá una cosa por vez", text: "Conservá lo que funcionó y editá una sola frase entre intento e intento." },
    ],
    example: {
      label: "Ejemplo",
      text: "Un farero en una costa rocosa al atardecer, plano general, luz cálida de lámpara, foto analógica",
      cta: "Probalo en Imagen",
    },
  },
} as const;
