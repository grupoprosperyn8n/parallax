/**
 * The words and lists on the home page (/) and the Explore feed (/explore). Layout and style
 * come from the design; everything here is Parallax's own. Pictures are `Artwork` slots,
 * named in each entry, so they can be filled in later without touching the components.
 */
import { brand } from "@/config/brand";
import { routes } from "@/content/site";

export interface HomeSlide {
  id: string;
  title: string;
  sub: string;
  href: string;
  /** The `Artwork` slot behind the slide. */
  art: string;
}

/** The hero carousel. Each slide points at one of Parallax's own studios or pages. */
export const heroSlides: HomeSlide[] = [
  { id: "image", title: `${brand.name} Imagen`, sub: "Todos los modelos de imagen en un solo compositor, con el precio a la vista.", href: routes.image, art: "home/slide-image" },
  { id: "video", title: `${brand.name} Video`, sub: "Convertí una línea de texto o una imagen fija en un plano en movimiento.", href: routes.video, art: "home/slide-video" },
  { id: "cinema", title: "Estudio de Cine", sub: "Planeá la escena, armá la cámara y a rodar.", href: routes.cinema, art: "home/slide-cinema" },
  { id: "remix", title: `${brand.name} Remix`, sub: "Subís un archivo y sacás todas las versiones que quieras.", href: routes.remix, art: "home/slide-remix" },
  { id: "audio", title: `${brand.name} Audio`, sub: "Voces y música para todo lo que creás.", href: routes.audio, art: "home/slide-audio" },
];

export const carouselWords = {
  label: "Estudios destacados",
  previous: "Diapositiva anterior",
  next: "Diapositiva siguiente",
  goTo: (n: number, of: number) => `Diapositiva ${n} de ${of}`,
};

/** The launch offer card. The code, end time and link come from `promo` in site.ts. */
export const promoCard = {
  timerLabel: "La oferta termina en",
  lineOne: "Semana de lanzamiento",
  lineTwo: "100 créditos gratis",
  body: (code: string) =>
    `Creá tu cuenta gratis e ingresá el código ${code} para sumar 100 créditos en cualquier estudio: imágenes, video, voces y música.`,
  /** The same offer, said to someone who already has an account. */
  memberBody: (code: string) =>
    `Ingresá el código ${code} en tu billetera para sumar 100 créditos en cualquier estudio: imágenes, video, voces y música.`,
  sticker: (code: string) => ["Usá el código", code],
  /** Shown instead once the offer is over. */
  after: {
    lineOne: "Empezá gratis",
    lineTwo: "Sin tarjeta",
    body: "Creá una cuenta en segundos y probá todos los estudios. Mirá el precio de cada generación antes de presionar Generar.",
    cta: "Creá tu cuenta gratis",
    /** For someone who already has an account. */
    memberBody: "Todos los estudios están abiertos para vos. Mirá el precio de cada generación antes de presionar Generar.",
    memberCta: "Empezá a crear",
  },
};

export interface FeatureTile {
  id: string;
  title: string;
  sub: string;
  href: string;
  icon: "remix" | "video" | "supercomputer" | "cinema" | "mcp" | "horizon";
  /** The small label after the title, matching the top nav. */
  tag?: { label: string; tone: "brand" | "neutral" };
}

/** The six tiles beside the offer card. */
export const featureTiles: FeatureTile[] = [
  { id: "remix", title: `${brand.name} Remix`, sub: "Un clip, muchas versiones", href: routes.remix, icon: "remix", tag: { label: "Destacados", tone: "brand" } },
  { id: "video", title: `${brand.name} Video`, sub: "Texto e imágenes fijas en movimiento", href: routes.video, icon: "video" },
  { id: "supercomputer", title: "Supercomputadora", sub: "Un agente que lleva adelante proyectos enteros", href: routes.supercomputer, icon: "supercomputer" },
  { id: "cinema", title: "Estudio de Cine", sub: "Planos con movimientos de cámara reales", href: routes.cinema, icon: "cinema" },
  { id: "mcp", title: `${brand.name} MCP`, sub: "Generá desde el asistente que ya usás", href: routes.mcp, icon: "mcp" },
  { id: "horizon", title: `${brand.name} Horizon`, sub: "Una nueva forma de editar, en preparación", href: routes.horizon, icon: "horizon", tag: { label: "Pronto", tone: "neutral" } },
];

/** The big black MCP panel. */
export const mcpShowcase = {
  lineOne: brand.name,
  lineTwo: "MCP",
  sub: "En el asistente que ya usás",
  primary: { label: "Conectá el MCP", href: routes.mcp },
  secondary: { label: "Leé la API", href: routes.developer },
  seeAll: { label: "Ver todo", href: routes.mcp },
  cards: [
    { id: "storyboard", title: "Armá el storyboard de un corto a partir de un guion", chips: ["Imagen", "Video"], art: "home/mcp-storyboard", wash: "#3B4A63E6" },
    { id: "product", title: "Fotografiá un set de productos para un negocio", chips: ["Imagen", "Lote"], art: "home/mcp-product", wash: "#5C4A3AE6" },
    { id: "podcast", title: "Poné la voz de una intro de podcast con música", chips: ["Voz", "Música"], art: "home/mcp-podcast", wash: "#4A3B63E6" },
    { id: "game", title: "Dibujá los sprites de un juego de navegador", chips: ["Imagen", "Código"], art: "home/mcp-game", wash: "#3A5C4AE6" },
    { id: "trailer", title: "Armá un teaser", chips: ["Video"], art: "home/mcp-trailer", wash: "#00000000" },
    { id: "covers", title: "Tapas de disco", chips: ["Imagen"], art: "home/mcp-covers", wash: "#00000000" },
    { id: "explainer", title: "Video explicativo", chips: ["Video"], art: "home/mcp-explainer", wash: "#00000000" },
    { id: "ads", title: "Set de anuncios", chips: ["Imagen"], art: "home/mcp-ads", wash: "#00000000" },
  ],
};

export const contestBanner = {
  eyebrow: "Concurso abierto",
  closesIn: "Cierra en",
  prize: "Premio",
  cta: "Ver el concurso",
};

/** How a community grid is drawn. */
export type GridLook = "shorts" | "mosaic" | "wide" | "masonry";

export interface FeedSectionDef {
  id: string;
  title: string;
  sub: string;
  look: GridLook;
  /** The query sent to GET /api/explore. */
  query: Record<string, string>;
  more: { label: string; href: string };
  /** Two big buttons beside the heading (the mosaic section). */
  actions?: { label: string; href: string; tone: "lime" | "white" }[];
  /** Words for the empty state, and where its button goes. */
  empty: { line: string; cta: string; href: string };
}

export const feedSections: Record<string, FeedSectionDef> = {
  shorts: {
    id: "shorts",
    title: `${brand.name} Shorts`,
    sub: "Videos verticales cortos que hizo la comunidad esta semana. Pasá el mouse por uno para reproducirlo y después hacé el tuyo.",
    look: "shorts",
    query: { tab: "trending", kind: "video" },
    more: { label: "Hacé un short", href: routes.shorts },
    empty: { line: "Todavía no hay videos compartidos. Hacé uno y sé el primero en esta pared.", cta: "Hacé un video", href: routes.video },
  },
  trending: {
    id: "trending",
    title: "Tendencias en la comunidad",
    sub: "Lo que la gente está marcando, guardando y comentando ahora mismo. Abrí cualquier pieza para ver cómo se hizo.",
    look: "mosaic",
    query: { tab: "trending" },
    more: { label: "Abrir Explorar", href: routes.explore },
    actions: [
      { label: "Empezá a crear", href: routes.image, tone: "lime" },
      { label: "Saber más", href: routes.guide, tone: "white" },
    ],
    empty: { line: "Todavía no se compartió nada. Tu trabajo puede inaugurar esta pared.", cta: "Empezá a crear", href: routes.image },
  },
  fresh: {
    id: "fresh",
    title: "Recién salido de la comunidad",
    sub: "Lo más nuevo, con el prompt y el modelo detrás de cada pieza",
    look: "wide",
    query: { tab: "new" },
    more: { label: "Explorar la comunidad", href: routes.explore },
    empty: { line: "Todavía no hay publicaciones. Publicá algo desde tu biblioteca y sé el primero.", cta: "Abrí tu biblioteca", href: routes.library },
  },
  video: {
    id: "video",
    title: `${brand.name} Video`,
    sub: "Los videos con más me gusta de la semana",
    look: "masonry",
    query: { tab: "top", period: "week", kind: "video" },
    more: { label: "Ver todos los videos", href: `${routes.explore}?kind=video` },
    empty: { line: "Todavía no se compartieron videos esta semana. Hacé el primero.", cta: "Hacé un video", href: routes.video },
  },
  image: {
    id: "image",
    title: `${brand.name} Imagen`,
    sub: "Las imágenes con más me gusta de la semana",
    look: "masonry",
    query: { tab: "top", period: "week", kind: "image" },
    more: { label: "Ver todas las imágenes", href: `${routes.explore}?kind=image` },
    empty: { line: "Todavía no se compartieron imágenes esta semana. Hacé la primera.", cta: "Hacé una imagen", href: routes.image },
  },
  month: {
    id: "month",
    title: "Lo mejor del mes",
    sub: "El trabajo con más me gusta de los últimos treinta días",
    look: "masonry",
    query: { tab: "top", period: "month" },
    more: { label: "Ver lo mejor del mes", href: `${routes.explore}?tab=top&period=month` },
    empty: { line: "Todavía no hay me gusta este mes. Compartí algo que le encante a la gente.", cta: "Empezá a crear", href: routes.image },
  },
};

/** A section for one of the models people use most. Only drawn when that model has posts. */
export const modelSection = {
  sub: (posts: number) => `Hecho con este modelo por la comunidad: ${new Intl.NumberFormat("es-AR").format(posts)} ${posts === 1 ? "publicación" : "publicaciones"}`,
  more: (name: string) => `Ver todo de ${name}`,
};

/** The two wide banners between the grids. */
export const banners = {
  canvas: {
    eyebrow: "Nueva función",
    lines: ["Un lienzo.", "Cada paso."],
    sub: ["Tableros de inspiración, pasos encadenados y tableros compartidos,", "todo en un solo lienzo"],
    cta: { label: "Probá Canvas", href: routes.canvas },
    art: "home/banner-canvas",
  },
  cinema: {
    tag: "Estudio de Cine",
    lines: ["El mismo elenco", "en cada escena"],
    sub: "Definí tus personajes una vez. Cada plano los mantiene.",
    cta: { label: "Abrir Cine", href: routes.cinema },
    art: "home/banner-cinema",
  },
};

/** The chips at the bottom: every place in Parallax. */
export const moreFeatures = {
  title: "Más de Parallax",
  links: [
    { label: "Imagen", href: routes.image },
    { label: "Video", href: routes.video },
    { label: "Audio", href: routes.audio },
    { label: "Estudio de Cine", href: routes.cinema },
    { label: "Remix", href: routes.remix },
    { label: "Shorts", href: routes.shorts },
    { label: "Estudio de Anuncios", href: routes.ads },
    { label: "Supercomputadora", href: routes.supercomputer },
    { label: "Canvas", href: routes.canvas },
    { label: "Apps", href: routes.apps },
    { label: "Horizon", href: routes.horizon },
    { label: "Concursos", href: routes.contests },
    { label: "Comunidad", href: routes.community },
    { label: "Explorar", href: routes.explore },
    { label: "Biblioteca", href: routes.library },
    { label: "MCP", href: routes.mcp },
    { label: "API", href: routes.developer },
    { label: "Guía", href: routes.guide },
    { label: "Novedades", href: routes.whatsNew },
    { label: "Precios", href: routes.pricing },
    { label: "Empresas", href: routes.enterprise },
    { label: "Invitá a tus amigos", href: routes.invite },
  ],
};

/** Words on a community tile and in the feed states. */
export const tileWords = {
  by: (name: string) => `por ${name}`,
  likes: (n: string) => `${n} me gusta`,
  views: (n: string) => `${n} reproducciones`,
  like: "Me gusta",
  unlike: "Quitar me gusta",
  save: "Guardar",
  unsave: "Quitar de guardados",
  untitled: "Sin título",
  loadError: "No se pudo cargar el feed.",
  retry: "Intentá de nuevo",
};

/** The Explore page. */
export const exploreWords = {
  title: "Explorar",
  sub: `Trabajos compartidos por gente que crea con ${brand.name}`,
  tabs: [
    { id: "trending", label: "Tendencias" },
    { id: "new", label: "Nuevo" },
    { id: "top", label: "Destacados" },
    { id: "following", label: "Siguiendo" },
  ],
  periods: [
    { id: "day", label: "Hoy" },
    { id: "week", label: "Esta semana" },
    { id: "month", label: "Este mes" },
    { id: "all", label: "Todo el tiempo" },
  ],
  kinds: [
    { id: "", label: "Todo" },
    { id: "image", label: "Imágenes" },
    { id: "video", label: "Videos" },
    { id: "audio", label: "Audio" },
  ],
  modelLabel: "Modelo",
  anyModel: "Cualquier modelo",
  tagsLabel: "Etiquetas populares",
  clearTag: "Quitar etiqueta",
  loadingMore: "Cargando más",
  end: "Llegaste al final.",
  empty: {
    line: "Acá todavía no hay nada. Hacé algo, compartilo y sé el primero.",
    cta: "Empezá a crear",
    href: routes.image,
  },
  followingSignedOut: {
    line: "Iniciá sesión para ver los trabajos nuevos de los miembros que seguís.",
    cta: "Creá tu cuenta gratis",
  },
  followingEmpty: {
    line: "Nadie de los que seguís compartió nada todavía. Buscá miembros que te gusten en Tendencias.",
    cta: "Ver las tendencias",
  },
  signInToLike: "Creá una cuenta gratis para dar me gusta y guardar trabajos.",
};
