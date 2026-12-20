/**
 * Everything on screen that is ours rather than the design system's: page addresses, nav
 * labels, hero copy and pictures. The layout, type, colour and spacing come
 * from the design; the words and images here are original. Change the product's voice
 * in this one file.
 */
import { brand } from "@/config/brand";

/** Every page address. Link with these, never with a typed-out string. */
export const routes = {
  home: "/",
  explore: "/explore",
  community: "/community",
  /** One public post: `${routes.post}/<post id>`. */
  post: "/community/post",
  /** A member's public page: `${routes.profile}/<handle>`. */
  profile: "/u",
  image: "/image",
  video: "/video",
  audio: "/audio",
  mcp: "/mcp",
  developer: "/developer",
  cinema: "/cinema",
  remix: "/remix",
  horizon: "/horizon",
  contests: "/contests",
  shorts: "/shorts",
  ads: "/ads",
  supercomputer: "/supercomputer",
  canvas: "/canvas",
  apps: "/apps",
  library: "/library",
  guide: "/guide",
  login: "/login",
  join: "/join",
  settings: "/settings",
  notifications: "/notifications",
  whatsNew: "/whats-new",
  search: "/search",
} as const;

export type NavId =
  | "explore"
  | "image"
  | "video"
  | "audio"
  | "mcp"
  | "developer"
  | "cinema"
  | "remix"
  | "horizon"
  | "contests"
  | "shorts"
  | "ads"
  | "supercomputer"
  | "canvas"
  | "apps"
  | "library";

export interface NavLink {
  id: NavId;
  href: string;
  label: string;
  /** The small label after the name. `brand` is lime, `neutral` is grey. */
  tag?: { label: string; tone: "brand" | "neutral" };
  /** Drawn in the silver gradient. */
  chrome?: boolean;
}

/** Left of the divider in the top nav. */
export const navPrimary: NavLink[] = [
  { id: "explore", href: routes.explore, label: "Explorar" },
  { id: "image", href: routes.image, label: "Imagen" },
  { id: "video", href: routes.video, label: "Video" },
  { id: "audio", href: routes.audio, label: "Audio" },
  { id: "mcp", href: routes.mcp, label: "MCP" },
  { id: "developer", href: routes.developer, label: "API" },
];

/** Right of the divider: the studios. */
export const navStudios: NavLink[] = [
  { id: "cinema", href: routes.cinema, label: "Estudio de Cine" },
  { id: "remix", href: routes.remix, label: "Remix", tag: { label: "Destacados", tone: "brand" } },
  { id: "horizon", href: routes.horizon, label: "Horizon", tag: { label: "Pronto", tone: "neutral" } },
  { id: "contests", href: routes.contests, label: "Concursos", chrome: true },
  { id: "shorts", href: routes.shorts, label: "Shorts", tag: { label: "Nuevo", tone: "neutral" } },
  { id: "ads", href: routes.ads, label: "Estudio de Anuncios" },
];

/** The empty state of each create page: four tiles, two lines, one sentence. */
export const heroes = {
  image: {
    tiles: ["/media/hero/tile-1.jpg", "/media/hero/tile-2.jpg", "/media/hero/tile-3.jpg", "/media/hero/tile-4.jpg"],
    lineOne: "Creá tu primera imagen con",
    lineTwo: `${brand.name} Imagen`,
    sub: "Escribí un sujeto, un lugar, un ánimo o un estilo, y presioná Generar para verla",
    placeholder: "Describí la imagen que tenés en mente",
  },
} as const;

/** The pill at the top of an empty create page. */
export const guideHint = {
  id: "guide-hint-v1",
  title: "¿No sabés por dónde empezar?",
  sub: "Seguí la guía hasta tu primera imagen",
  cta: { label: "Abrir la guía", href: routes.guide },
} as const;
