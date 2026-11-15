/** Every word on the Audio page, in one place. */

export type AudioSurface = "speech" | "music";

export const audioTabs: { surface: AudioSurface; label: string }[] = [
  { surface: "speech", label: "Texto a voz" },
  { surface: "music", label: "Música" },
];

export const audioCopy = {
  speech: {
    scriptLabel: "Guion",
    scriptHint: "Escribí exactamente lo que tiene que decir la voz. La puntuación marca las pausas.",
    scriptInfo: "Cada carácter se lee en voz alta. El precio sigue el largo del guion.",
    hero: {
      title: "Dale voz a cualquier guion",
      lead: "Voz natural a partir de tus propias palabras, lista para meter en un proyecto",
      cards: [
        { title: "Elegí una voz", body: "Elegí un modelo y después una voz, un tono y un ritmo", art: "audio/speech-voices" },
        { title: "Escribí y generá", body: "Pegá tu guion, ajustá los detalles y presioná Generar", art: "audio/speech-settings" },
      ],
    },
  },
  music: {
    scriptLabel: "Describí la pista",
    scriptHint: "Género, clima, instrumentos, tempo. Sumá la letra en los ajustes de abajo.",
    scriptInfo: "Decí cómo tiene que sonar. Desactivá Instrumental para agregar una voz y palabras.",
    hero: {
      title: "Musicalizá tu próxima idea",
      lead: "Describí un sonido y recibí una pista terminada en menos de un minuto",
      cards: [
        { title: "Describí el sonido", body: "Nombrá un género, un clima y los instrumentos que escuchás", art: "audio/music-describe" },
        { title: "Sumá letra o dejalo puro", body: "Escribí tu propia letra o dejá la pista instrumental", art: "audio/music-lyrics" },
      ],
    },
  },
  model: "Modelo",
  batch: "Cantidad por lote",
  optional: "Opcional",
  advanced: "Ajustes avanzados",
  generate: "Generar",
  history: "Historial",
  howItWorks: "Cómo funciona",
  filters: "Filtros",
  filterAll: "Todo",
  filterFavorites: "Favoritos",
  filterSpeech: "Solo voz",
  filterMusic: "Solo música",
  noFavorites: "Todavía no hay nada marcado como favorito.",
  noMatches: "No hay nada para este filtro.",
  showAll: "Mostrar todo",
  listLabel: "Tu audio",
  queued: "En cola",
  running: "Creándolo",
  failedNote: "Los créditos volvieron a tu saldo.",
  failedFallback: "Este no salió bien.",
  tryAgain: "Probar de nuevo",
  useAgain: "Usar estos ajustes",
  download: "Descargar",
  favorite: "Agregar a favoritos",
  unfavorite: "Quitar de favoritos",
  remove: "Quitar",
  cancel: "Cancelar",
  removeTitle: "¿Quitar esta pista?",
  removeBody: "El archivo se borra definitivamente y no se puede recuperar. Los créditos gastados no se devuelven.",
  removeConfirm: "Quitar definitivamente",
  keep: "Conservarla",
  play: "Reproducir",
  pause: "Pausar",
  seek: "Posición",
  noResult: "El modelo no devolvió nada. Los créditos se te devolvieron.",
  guestNote: "Estás probando Parallax como invitado. Creá una cuenta para guardar lo que hacés.",
  visitorNote: "Escribí un guion y presioná Generar para escucharlo. Iniciá sesión para ver tu historial.",
  createAccount: "Crear cuenta",
  signIn: "Iniciar sesión",
  dismiss: "Descartar",
  needAccount: "Creá una cuenta para seguir.",
} as const;
