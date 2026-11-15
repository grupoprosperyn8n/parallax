/**
 * The Shorts studio's own words and sample ideas. Layout and style come from the design;
 * every line here is Parallax's. Keep lines about as long as the ones they replace.
 */

/** Longest clip this page asks for, in seconds. A short stays short. */
export const SHORT_MAX_SECONDS = 10;
/** The frame every short is made in. */
export const SHORT_ASPECT = "9:16";
/** The label on jobs queued from this page, so its results stay apart from the Video studio's. */
export const SHORTS_SURFACE = "shorts";

export interface ShortIdea {
  id: string;
  title: string;
  prompt: string;
}

/** Sample ideas for the first tab. Each tile is an `Artwork` slot: `shorts/idea-<id>` and `shorts/idea-<id>-frame`. */
export const shortIdeas: ShortIdea[] = [
  {
    id: "lighthouse",
    title: "Noche en el faro",
    prompt: "Un acercamiento lento hacia un faro de noche, olas que rompen abajo, el haz de luz barriendo la niebla marina, encuadre vertical",
  },
  {
    id: "paper-city",
    title: "La ciudad de papel despierta",
    prompt: "Una ciudad plegada en papel se despliega al amanecer, tranvías de papel diminutos que empiezan a moverse, luz cálida y suave, primeros planos macro",
  },
  {
    id: "noodle-stall",
    title: "Puesto de fideos de medianoche",
    prompt: "Vapor que sube de un puesto de fideos callejero bajo la lluvia, carteles de neón reflejados en los charcos, primeros planos en cámara en mano",
  },
  {
    id: "desert-run",
    title: "Carrera por el desierto",
    prompt: "Un corredor cruza dunas de arena roja en la hora dorada, plano de seguimiento bajo, polvo que queda atrás, viento en el encuadre",
  },
  {
    id: "tiny-garden",
    title: "Un jardín en un frasco",
    prompt: "Cámara rápida de musgo y helechos diminutos que crecen dentro de un frasco de vidrio en una ventana, la luz de la mañana que se mueve",
  },
  {
    id: "vinyl",
    title: "Buscando discos en la disquería",
    prompt: "Dedos que hojean vinilos en un cajón, foco superficial, polvo en la luz, una funda que se saca",
  },
  {
    id: "glacier",
    title: "Bajo el glaciar",
    prompt: "Caminata por una cueva de hielo azul, la luz se filtra por el techo, agua que gotea, desplazamiento lento y constante",
  },
  {
    id: "clay",
    title: "Arcilla en el torno",
    prompt: "Manos que moldean un cuenco de arcilla en un torno de alfarero que gira, vista desde arriba y después de costado, arcilla húmeda que brilla",
  },
  {
    id: "kite",
    title: "Barriletes sobre los acantilados",
    prompt: "Barriletes de colores bailan sobre acantilados verdes, un plano amplio que se inclina hacia un cielo despejado, gaviotas que pasan",
  },
  {
    id: "comet",
    title: "Cometa sobre la granja",
    prompt: "Un cometa cruza un cielo estrellado sobre una granja tranquila, un perro mira hacia arriba, la cámara asciende despacio",
  },
];

export const shortsCopy = {
  hero: {
    word: "Cortos",
    sub: "Estudio",
    line: "Convertí una idea en un video vertical corto, listo para publicar.",
    start: "Empezar a generar",
    how: "¿Cómo funciona?",
  },
  tabs: {
    label: "Cortos",
    ideas: "Ideas para arrancar",
    mine: "Tus cortos",
  },
  idea: {
    use: (title: string) => `Usar esta idea: ${title}`,
    hint: "Usar esta idea",
  },
  how: {
    title: "Cómo funcionan los Cortos",
    steps: [
      { title: "Escribí una idea", body: "Describí la escena en una o dos frases, o partí de una idea de abajo." },
      { title: "Elegí un modelo y un largo", body: `Cada corto se hace en vertical (${SHORT_ASPECT}) y dura hasta ${SHORT_MAX_SECONDS} segundos.` },
      { title: "Generá y quedate con el mejor", body: "Tus cortos aparecen acá a medida que terminan. Pasá el mouse para reproducir, abrí para descargar." },
    ],
    start: "Empezar a generar",
  },
  form: {
    title: "Corto nuevo",
    promptLabel: "Tu idea",
    placeholder: "Describí tu corto: quién o qué, dónde y cómo se mueve la cámara",
    model: "Modelo",
    frame: "Encuadre",
    frameValue: "Vertical 9:16",
    length: "Duración",
    reference: "Imagen inicial",
    settings: "Ajustes",
    generate: "Generar",
    cost: (credits: string) => `${credits} créditos`,
    noPrice: "El precio aparece cuando completás el formulario",
    guest: "Estás probando Parallax como invitado. Creá una cuenta para guardar tus cortos.",
    join: "Crear cuenta",
    topUp: "Comprar créditos",
    dismiss: "Descartar",
    noModels: "Ahora mismo ningún modelo puede hacer video vertical.",
  },
  mine: {
    label: "Tus cortos",
    loading: "Cargando tus cortos",
    emptyTitle: "Tus cortos van a aparecer acá.",
    emptyBody: "Partí de una idea. Cada corto es vertical y dura unos segundos.",
    signedOut: "Hacé tu primer corto en un minuto. No hace falta cuenta para probar.",
    start: "Empezar a generar",
  },
  tile: {
    open: (prompt: string) => `Abrir: ${prompt}`,
    queued: "En cola",
    running: "Creándolo",
    cancel: "Cancelar",
    remove: "Quitar",
    retry: "Probar de nuevo",
    failedFallback: "Este no salió bien.",
    refunded: "Tus créditos volvieron.",
  },
  viewer: {
    title: "Tu corto",
    download: "Descargar",
    favorite: "Favorito",
    unfavorite: "En favoritos",
    remove: "Eliminar",
    confirmRemove: "Eliminar definitivamente",
    confirmText: "Este corto y su archivo se borran para siempre.",
    keep: "Conservarlo",
    reuse: "Usar estos ajustes",
    prompt: "Idea",
    model: "Modelo",
    length: "Duración",
    made: "Creado",
    cost: "Costo",
    seconds: (s: number) => `${s}s`,
    credits: (c: string) => `${c} créditos`,
  },
  notice: {
    queued: "Tu corto está en camino.",
    removed: "Corto eliminado.",
  },
};
