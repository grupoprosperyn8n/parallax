/**
 * The shell's own words and lists: the big nav menus, the account menu, the bell, the small-screen
 * panel and the footer. Page addresses come from `routes`; model names come from the registry.
 */
import { brand } from "@/config/brand";
import { routes } from "@/content/site";

/** Which nav links open a big menu, and what each menu lists. */
export type MenuId = "image" | "video" | "audio";

/** Icon names map to lucide icons in `nav-menu.tsx`. */
export type FeatureIcon =
  | "image"
  | "canvas"
  | "apps"
  | "library"
  | "explore"
  | "video"
  | "cinema"
  | "remix"
  | "shorts"
  | "ads"
  | "speech"
  | "music"
  | "contests";

export interface MenuFeature {
  label: string;
  blurb: string;
  href: string;
  icon: FeatureIcon;
}

export interface MenuSpec {
  /** Heading over the left column. */
  featuresLabel: string;
  features: MenuFeature[];
  /** Heading over the right column. */
  modelsLabel: string;
  /** Registry surfaces whose models fill the right column, in order. */
  surfaces: string[];
  /** The create page the model rows open, with `?model=<id>`. */
  studio: string;
}

export const navMenus: Record<MenuId, MenuSpec> = {
  image: {
    featuresLabel: "Funciones",
    features: [
      { label: "Crear imagen", blurb: "Convertí una frase en una imagen", href: routes.image, icon: "image" },
      { label: "Lienzo", blurb: "Armá ideas y ejecutalas como un flujo", href: routes.canvas, icon: "canvas" },
      { label: "Apps", blurb: "Herramientas de un clic sobre los modelos", href: routes.apps, icon: "apps" },
      { label: "Remix", blurb: "Subí una imagen y obtené nuevas versiones", href: routes.remix, icon: "remix" },
      { label: "Explorar", blurb: "Mirá qué está creando la gente ahora", href: routes.explore, icon: "explore" },
      { label: "Biblioteca", blurb: "Todo lo que hiciste, en un solo lugar", href: routes.library, icon: "library" },
    ],
    modelsLabel: "Modelos",
    surfaces: ["image"],
    studio: routes.image,
  },
  video: {
    featuresLabel: "Funciones",
    features: [
      { label: "Crear video", blurb: "Tomas desde texto, fotogramas y referencias", href: routes.video, icon: "video" },
      { label: "Estudio de cine", blurb: "Dirigí una escena con cámara y lente", href: routes.cinema, icon: "cinema" },
      { label: "Shorts", blurb: "De un guion a un corto listo", href: routes.shorts, icon: "shorts" },
      { label: "Estudio de avisos", blurb: "Videos y fotos de producto para una marca", href: routes.ads, icon: "ads" },
      { label: "Remix", blurb: "Entra un clip, salen muchas versiones", href: routes.remix, icon: "remix" },
      { label: "Concursos", blurb: "Hacé un corto y participá de la convocatoria del mes", href: routes.contests, icon: "contests" },
      { label: "Lienzo", blurb: "Armá ideas y ejecutalas como un flujo", href: routes.canvas, icon: "canvas" },
    ],
    modelsLabel: "Modelos",
    surfaces: ["video"],
    studio: routes.video,
  },
  audio: {
    featuresLabel: "Funciones",
    features: [
      { label: "Texto a voz", blurb: "Leé cualquier guion con una voz natural", href: routes.audio, icon: "speech" },
      { label: "Música", blurb: "Escribí un tema desde una descripción corta", href: routes.audio, icon: "music" },
      { label: "Biblioteca", blurb: "Todas las tomas que generaste", href: routes.library, icon: "library" },
    ],
    modelsLabel: "Modelos",
    surfaces: ["speech", "music"],
    studio: routes.audio,
  },
};

/** Small labels on a model row. */
export const modelFlags = {
  featured: "Destacado",
  soon: "Pronto",
  offline: "No disponible",
} as const;

export const navWords = {
  home: `Inicio de ${brand.name}`,
  search: "Buscar",
  language: "Idioma",
  languageNote: "Estamos sumando más idiomas.",
  english: "Español",
  enterprise: "Empresas",
  pricing: "Precios",
  upgrade: "Mejorar plan",
  login: "Iniciar sesión",
  join: "Empezar",
  library: "Biblioteca",
  invite: "Invitá a un amigo y ganá créditos",
  account: "Tu cuenta",
  openMenu: "Abrir menú",
  closeMenu: "Cerrar menú",
  panelTitle: "Menú",
  studios: "Estudios",
  pages: "Páginas",
  menuOf: (label: string) => `Menú de ${label}`,
} as const;

export const bellWords = {
  label: (n: number) => (n === 0 ? "Notificaciones" : n === 1 ? "Notificaciones, 1 sin leer" : `Notificaciones, ${n} sin leer`),
} as const;

export const accountWords = {
  creditsHeading: "Créditos",
  creditsHint: "Cada generación gasta créditos. El precio aparece en el botón Generar antes de que lo toques.",
  left: (amount: string) => `Te quedan ${amount}`,
  meter: (pct: number) => `Te queda ${pct}% de los créditos del mes`,
  topUp: "Recargar créditos",
  upgrade: "Mejorar plan",
  changePlan: "Cambiar de plan",
  get: "Elegir",
  viewProfile: "Ver perfil",
  settings: "Gestionar cuenta",
  library: "Tu biblioteca",
  invite: "Invitar amigos",
  whatsNew: "Novedades",
  help: "Guía",
  logOut: "Cerrar sesión",
  loggingOut: "Cerrando sesión…",
  logOutFailed: "No se pudo cerrar sesión. Probá de nuevo.",
  plan: (name: string) => `Plan ${name}`,
  guest: "Invitado",
  guestNote: "Creá una cuenta para guardar lo que hacés.",
  createAccount: "Crear cuenta",
} as const;

export const footerWords = {
  legal: `© 2026 ${brand.name}.`,
  rights: "Todos los derechos reservados.",
  links: [
    { label: "Guía", href: routes.guide },
    { label: "Novedades", href: routes.whatsNew },
    { label: "API", href: routes.developer },
    { label: "Empresas", href: routes.enterprise },
    { label: "Precios", href: routes.pricing },
  ],
} as const;
