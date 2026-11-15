/**
 * Words and lists for the Remix studio (/remix). Remix takes a picture the member already has
 * and a direction, and makes a new moving version of it.
 */

/** The jobs this page makes carry this surface, so the History tab lists only its own work. */
export const REMIX_SURFACE = "remix";

/**
 * The Mode row. Each mode is one real model from the video registry that starts from a
 * picture (it has a `start` slot). Standard is the cheaper one, Pro the higher-fidelity one.
 */
export const remixModes = [
  { id: "standard", label: "Estándar", modelId: "wan-3", hint: "Rápido y más económico" },
  { id: "pro", label: "Pro", modelId: "wan-3-prime", hint: "Más detalle" },
] as const;

export type RemixModeId = (typeof remixModes)[number]["id"];

export const remixCopy = {
  kicker: "De foto a movimiento",
  wordmark: "Remix",
  source: {
    /** How the page names the picture when it is missing: "Add a source picture first." */
    name: "Una foto de origen",
    title: ["Agregá una foto de origen", "para ponerla en movimiento"],
    hint: "PNG, JPG o WebP, una sola foto",
    uploading: "Subiendo…",
    replace: "Quitar la foto de origen",
  },
  ending: {
    title: ["Agregá una foto final", "para que la toma cierre ahí"],
    hint: "Opcional, una sola foto",
    replace: "Quitar la foto final",
  },
  prompt: {
    label: "Indicación",
    placeholder: "Describí la versión nueva: qué cambia, cómo se mueve, la luz.",
    /** Sent when the Prompt switch is off and the model needs words: the picture simply comes to life. */
    fallback: "Dale vida a la foto con un movimiento suave y natural.",
  },
  mode: "Modo",
  quality: "Calidad",
  generate: "Generar",
  tabs: { ideas: "Direcciones", history: "Historial" },
  hero: {
    title: "Una foto, muchas versiones",
    body: "Partí de una imagen tuya, elegí una dirección de abajo o escribí la tuya, y llevate una versión nueva en movimiento con el look que elijas.",
  },
  useDirection: "Usar esta dirección",
  history: {
    label: "Tus remixes",
    emptyTitle: "Todavía no hay remixes",
    emptyBody: "Agregá una foto a la izquierda, dale una dirección y presioná Generar.",
    signedOutTitle: "Tus remixes viven acá",
    signedOutBody: "Hacé el primero como invitado, o iniciá sesión para ver los remixes que hiciste antes.",
    signIn: "Iniciar sesión",
    guestNote: "Estás probando Remix como invitado. Creá una cuenta para guardarlos.",
    createAccount: "Crear cuenta",
    making: "Creándolo",
    waiting: "En cola",
    failedNote: "Los créditos volvieron a tu saldo.",
    retry: "Probar de nuevo",
    open: "Abrir",
  },
  viewer: {
    title: "Remix",
    download: "Descargar",
    favorite: "Favorito",
    unfavorite: "Quitar de favoritos",
    remove: "Eliminar",
    confirmRemove: "¿Eliminar definitivamente?",
    confirmYes: "Eliminar",
    confirmNo: "Conservar",
    reuse: "Usar estos ajustes",
  },
};

/** The category row over the example gallery. */
export const remixCategories = ["Todos", "Cotidiano", "Juguetón", "Animales", "Música", "Viaje", "Deporte"] as const;
export type RemixCategory = (typeof remixCategories)[number];

/**
 * Sample directions for the example gallery. Each tile is an `Artwork` slot named
 * `remix/<id>`; `tall` tiles are 9:16, the others are wide.
 */
export const remixExamples: { id: string; title: string; category: Exclude<RemixCategory, "Todos">; tall: boolean; direction: string }[] = [
  { id: "rain-window", title: "Lluvia en el vidrio", category: "Cotidiano", tall: false, direction: "La lluvia empieza a golpear la ventana, la luz se vuelve azul y la cámara se acerca despacio." },
  { id: "leap", title: "Salto en el aire", category: "Deporte", tall: true, direction: "La figura se impulsa en un salto alto, el público de atrás se desenfoca, cámara lenta en el punto más alto." },
  { id: "paper-city", title: "Ciudad de papel", category: "Juguetón", tall: true, direction: "Todo se vuelve papel plegado y se despliega con suavidad, luz cálida de estudio, acercamiento lento." },
  { id: "dog-run", title: "Carrera en la playa", category: "Animales", tall: true, direction: "El perro corre hacia la cámara por la arena mojada, salpicaduras en el aire, plano de seguimiento bajo." },
  { id: "neon-stage", title: "Escenario de neón", category: "Música", tall: false, direction: "Las luces de neón laten al ritmo, la neblina cruza el escenario, la cámara lo rodea una vez." },
  { id: "night-train", title: "Tren nocturno", category: "Viaje", tall: true, direction: "Las luces de la ciudad pasan por la ventanilla del tren de noche, los reflejos resbalan por la cara." },
  { id: "kitchen", title: "Cocina de mañana", category: "Cotidiano", tall: true, direction: "Sale vapor de una taza, el sol se mueve sobre la mesa, una sensación tranquila de cámara en mano." },
  { id: "cat-nap", title: "Siesta al sol", category: "Animales", tall: false, direction: "El gato se estira en un parche de sol, el polvo flota en el haz de luz, zoom lento y suave." },
  { id: "clay", title: "Mundo de plastilina", category: "Juguetón", tall: false, direction: "Reinterpretá la escena como animación de plastilina blanda, movimientos cortos y saltarines, colores vivos." },
  { id: "snow-peak", title: "Viento en la cumbre", category: "Viaje", tall: false, direction: "La nieve golpea la cumbre, las nubes corren abajo, la cámara asciende despacio." },
  { id: "dance", title: "Baile en la terraza", category: "Música", tall: true, direction: "La figura se suelta en un baile relajado en una terraza al atardecer, la cámara gira a la altura de la cintura." },
  { id: "goal", title: "Gol en el último segundo", category: "Deporte", tall: false, direction: "La pelota entra al arco con comba, el encuadre se sacude, el papel picado estalla en las tribunas." },
];
