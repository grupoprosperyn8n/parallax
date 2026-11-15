/**
 * Everything that names the product lives here, so a rename is a one-file change.
 * This is an original brand. It reuses no name, logo, copy or artwork from any other product.
 */
export const brand = {
  name: "Parallax",
  tagline: "Un estudio para cada modelo generativo.",
  description:
    "Un estudio creativo de código abierto. Elegí un modelo, armá la toma y mirá el precio antes de apretar Generar.",
  /** Shown in the footer and the About dialog. */
  repoUrl: "",
  creditName: "crédito",
  creditNamePlural: "créditos",
} as const;

export interface NavItem {
  href: string;
  label: string;
  /** Short line shown under the label in menus and on the home page. */
  blurb: string;
}

/** Top-level destinations. Feature teams add pages under these paths. */
export const primaryNav: NavItem[] = [
  { href: "/explore", label: "Explore", blurb: "What people are making right now" },
  { href: "/image", label: "Image", blurb: "Imágenes fijas a partir de texto y referencias" },
  { href: "/video", label: "Video", blurb: "Tomas a partir de texto, fotogramas y referencias" },
  { href: "/audio", label: "Audio", blurb: "Voices and music" },
  { href: "/apps", label: "Apps", blurb: "Herramientas de un clic sobre los modelos" },
  { href: "/library", label: "Library", blurb: "Everything you have made" },
];
