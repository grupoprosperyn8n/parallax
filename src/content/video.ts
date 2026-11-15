/**
 * Words and sample lists for the Video studio (/video). Everything a member reads on that page
 * that is not a model name (those come from the registry) lives here.
 */

export const videoCopy = {
  tabs: { create: "Crear video", edit: "Editar video" },
  modes: { clip: "Texto y fotogramas", avatar: "Avatar que habla" },
  change: "Cambiar",
  model: "Modelo",
  prompt: "Indicación",
  promptPlaceholder: "Describí la toma: quién, dónde, cómo se mueve la cámara",
  moreSettings: "Más ajustes",
  generate: "Generar",
  signIn: "Iniciá sesión para generar",
  createAccount: "Crear cuenta",
  dismiss: "Descartar",
  remove: "Quitar",
  uploading: "Subiendo…",
  dropHint: "Arrastrá un archivo o hacé clic para buscar",
  slotCopy: {
    start: {
      title: ["Agregá un fotograma inicial", "para abrir la toma"],
      hint: "El primer fotograma del video",
    },
    end: {
      title: ["Agregá un fotograma final", "para cerrar la toma"],
      hint: "El video termina con esta imagen",
    },
    portrait: {
      title: ["Agregá un retrato", "de una cara nítida"],
      hint: "Funciona mejor una foto de frente",
    },
    voice: {
      title: ["Agregá una pista de voz", "para sincronizar los labios"],
      hint: "Opcional. Si no, el guion se lee en voz alta",
    },
  } as Record<string, { title: [string, string]; hint: string }>,
  edit: {
    title: "Editá material que ya tenés",
    body: "Los modelos de edición cambian un clip que subís y conservan el resto. Todavía no hay ninguno disponible.",
    back: "Mejor creá un video nuevo",
  },
  views: { examples: "Ejemplos", history: "Historial" },
  hero: {
    title: "Una idea, muchas tomas",
    body: "Partí de una indicación de ejemplo, agregá tus propios fotogramas de inicio y de fin, y convertí una imagen fija en una escena en movimiento.",
  },
  categories: [
    { id: "all", label: "Todas" },
    { id: "nature", label: "Naturaleza" },
    { id: "city", label: "Ciudad" },
    { id: "people", label: "Personas" },
    { id: "product", label: "Producto" },
    { id: "motion", label: "Movimiento" },
    { id: "stylised", label: "Estilizado" },
  ],
  useExample: "Usar esta indicación",
  history: {
    empty: "Tus videos van a aparecer acá",
    emptyBody:
      "Escribí una indicación a la izquierda y presioná Generar para crear tu primer clip.",
    emptyAction: "Ver ejemplos",
    signedOut: "Iniciá sesión para guardar tus videos",
    signedOutBody:
      "Todo lo que crees se guarda acá, con su indicación y sus ajustes.",
    queued: "En cola",
    running: "Creándolo",
    failed: "Este no salió bien.",
    refunded: "Los créditos volvieron a tu saldo.",
    retry: "Probar de nuevo",
    cancel: "Cancelar",
  },
  detail: {
    title: "Detalles del video",
    model: "Modelo",
    created: "Creado",
    download: "Descargar",
    favourite: "Favorito",
    unfavourite: "Quitar de favoritos",
    useSettings: "Usar estos ajustes",
    publish: "Publicar",
    published: "Publicado",
    viewPost: "Ver publicación",
    delete: "Eliminar",
    confirmDelete: "¿Eliminar definitivamente? El archivo no se puede recuperar.",
    confirm: "Eliminar",
    keep: "Conservarlo",
    noPrompt: "Sin indicación",
    membersOnly: "Creá una cuenta para publicar tus videos en la comunidad.",
  },
} as const;

export type ExampleShape = "wide" | "photo" | "tall";

export interface VideoExample {
  id: string;
  category: string;
  shape: ExampleShape;
  prompt: string;
}

/** Sample prompts for the example gallery. Each tile is an `Artwork` slot named `video/example-<id>`. */
export const videoExamples: VideoExample[] = [
  {
    id: "harbour-dawn",
    category: "nature",
    shape: "wide",
    prompt:
      "Acercamiento lento sobre un puerto pesquero tranquilo al amanecer, niebla sobre el agua, gaviotas que levantan vuelo desde los mástiles",
  },
  {
    id: "neon-rain",
    category: "city",
    shape: "photo",
    prompt:
      "Plano de seguimiento en cámara en mano por una calle nocturna empapada de lluvia, carteles de neón reflejados en los charcos, gente con paraguas",
  },
  {
    id: "dancer-studio",
    category: "people",
    shape: "tall",
    prompt:
      "Una bailarina gira en un estudio vacío iluminado por el sol, polvo en los haces de luz, la cámara la rodea despacio",
  },
  {
    id: "sneaker-turn",
    category: "product",
    shape: "tall",
    prompt:
      "Una zapatilla blanca que gira sobre un pedestal brillante, luz de estudio suave, fondo gris limpio, órbita de 360 fluida",
  },
  {
    id: "desert-drone",
    category: "nature",
    shape: "tall",
    prompt:
      "Un dron que asciende sobre dunas rojas al atardecer, sombras largas, un jeep solitario que deja una estela de polvo",
  },
  {
    id: "paper-city",
    category: "stylised",
    shape: "wide",
    prompt:
      "Una ciudad de papel se despliega desde un libro, autos diminutos que empiezan a moverse, clima cálido de stop-motion",
  },
  {
    id: "coffee-pour",
    category: "product",
    shape: "photo",
    prompt:
      "Macro en cámara lenta de leche vertida en café negro, patrones que se arremolinan, luz de mañana por la ventana",
  },
  {
    id: "skate-park",
    category: "motion",
    shape: "wide",
    prompt:
      "Un skater se lanza a un bowl de hormigón, cámara de seguimiento en contrapicado, hora dorada, lente ojo de pez",
  },
  {
    id: "market-crowd",
    category: "city",
    shape: "tall",
    prompt:
      "Cámara rápida de un mercado nocturno concurrido, faroles encendidos, multitudes que fluyen entre los puestos de comida",
  },
  {
    id: "forest-fox",
    category: "nature",
    shape: "photo",
    prompt:
      "Un zorro rojo sale de un bosque nevado y mira a la cámara, el vaho visible en el aire frío",
  },
  {
    id: "chef-flame",
    category: "people",
    shape: "wide",
    prompt:
      "Un chef saltea verduras en un wok en llamas, chispas y vapor, el ajetreo de la cocina de fondo",
  },
  {
    id: "ink-ocean",
    category: "stylised",
    shape: "tall",
    prompt:
      "Pintura a la aguada de olas del mar que empiezan a moverse y romper, pinceladas que quedan atrás",
  },
];
