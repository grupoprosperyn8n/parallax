/**
 * The cinema preset catalog, as data. Each entry has an id (stored), a label (shown)
 * and a `phrase` the prompt composer writes into the prompt. Ids are stable: never
 * rename one, add a new entry instead.
 */

export interface Preset {
  id: string;
  label: string;
  phrase: string;
}

const p = (id: string, label: string, phrase: string): Preset => ({ id, label, phrase });

/* ------------------------------ project look ------------------------------ */

export const FILM_STOCKS: Preset[] = [
  p("digital-clean", "Digital limpio", "shot on a clean modern digital cinema camera"),
  p("35mm-color", "Negativo color 35mm", "shot on 35mm colour negative film with fine grain"),
  p("16mm-grain", "16mm con grano", "shot on 16mm film with visible grain and soft edges"),
  p("super8-home", "Casera en Súper 8", "shot on Super 8 film, warm faded colours and heavy grain"),
  p("bw-silver", "Blanco y negro plata", "black and white film with rich silver tones"),
  p("video-90s", "Videocámara de los 90", "1990s camcorder video with soft detail and slight colour bleed"),
];

export const GRADES: Preset[] = [
  p("natural", "Natural", "natural, true-to-life colour"),
  p("teal-orange", "Verde azulado y naranja", "teal shadows and warm orange skin tones"),
  p("bleach-bypass", "Alto contraste desaturado", "desaturated, high-contrast bleach bypass grade"),
  p("golden-warm", "Cálido dorado", "warm golden colour grade"),
  p("cold-steel", "Acero frío", "cold blue-steel colour grade"),
  p("pastel-soft", "Pastel suave", "soft pastel palette with lifted blacks"),
  p("neon-night", "Noche de neón", "saturated magenta and cyan neon palette"),
  p("sepia-age", "Sepia envejecida", "aged sepia tones"),
];

export const LENS_FAMILIES: Preset[] = [
  p("spherical-sharp", "Esférica nítida", "sharp modern spherical lenses"),
  p("anamorphic", "Anamórfica", "anamorphic lenses with oval bokeh and horizontal flares"),
  p("vintage-soft", "Vintage suave", "vintage lenses with gentle softness and blooming highlights"),
  p("tilt-shift", "Basculación (tilt-shift)", "tilt-shift lens with a narrow plane of focus"),
];

export const LIGHTING_STYLES: Preset[] = [
  p("natural-light", "Luz natural", "natural available light"),
  p("high-key", "Clave alta", "bright, even high-key lighting"),
  p("low-key", "Clave baja", "low-key lighting with deep shadows"),
  p("golden-hour", "Hora dorada", "low golden-hour sunlight"),
  p("blue-hour", "Hora azul", "cool blue-hour twilight"),
  p("chiaroscuro", "Claroscuro", "strong chiaroscuro contrast from a single hard source"),
  p("practical-neon", "Neones de escena", "lit by neon signs and practical lights"),
  p("overcast-soft", "Nublado suave", "soft, diffused overcast light"),
  p("candlelight", "Luz de velas", "flickering warm candlelight"),
];

/* ---------------------------------- shot ---------------------------------- */

export const SHOT_SIZES: Preset[] = [
  p("extreme-wide", "Plano general extremo", "Extreme wide shot"),
  p("wide", "Plano general", "Wide shot"),
  p("full", "Plano entero", "Full shot"),
  p("medium-wide", "Plano medio largo", "Medium wide shot"),
  p("medium", "Plano medio", "Medium shot"),
  p("medium-close", "Plano medio corto", "Medium close-up"),
  p("close-up", "Primer plano", "Close-up"),
  p("extreme-close", "Primerísimo primer plano", "Extreme close-up"),
  p("insert", "Plano detalle", "Insert shot of a detail"),
  p("over-shoulder", "Sobre el hombro", "Over-the-shoulder shot"),
  p("pov", "Punto de vista", "Point-of-view shot"),
  p("two-shot", "Plano de dos", "Two-shot"),
];

export const ANGLES: Preset[] = [
  p("eye-level", "A la altura de los ojos", "at eye level"),
  p("low", "Contrapicado", "from a low angle"),
  p("high", "Picado", "from a high angle"),
  p("overhead", "Cenital", "from directly overhead"),
  p("dutch", "Inclinación holandesa", "with a tilted Dutch angle"),
  p("worms-eye", "Desde el suelo", "from ground level looking up"),
  p("aerial", "Aéreo", "from high in the air"),
];

export const MOVEMENTS: Preset[] = [
  p("static", "Cámara fija", "The camera is locked off and still."),
  p("push-in", "Acercamiento", "The camera slowly pushes in."),
  p("pull-out", "Alejamiento", "The camera slowly pulls back."),
  p("pan-left", "Paneo a la izquierda", "The camera pans left."),
  p("pan-right", "Paneo a la derecha", "The camera pans right."),
  p("tilt-up", "Tilt hacia arriba", "The camera tilts up."),
  p("tilt-down", "Tilt hacia abajo", "The camera tilts down."),
  p("track-left", "Travelling a la izquierda", "The camera tracks sideways to the left."),
  p("track-right", "Travelling a la derecha", "The camera tracks sideways to the right."),
  p("follow", "Seguimiento", "The camera follows the subject from behind."),
  p("lead", "Cámara adelante", "The camera moves backwards ahead of the subject."),
  p("orbit", "Órbita", "The camera orbits around the subject."),
  p("crane-up", "Grúa hacia arriba", "The camera rises on a crane."),
  p("crane-down", "Grúa hacia abajo", "The camera descends on a crane."),
  p("handheld", "Cámara en mano", "Handheld camera with natural shake."),
  p("dolly-zoom", "Dolly zoom", "A dolly zoom warps the background behind the subject."),
  p("whip-pan", "Paneo brusco", "A fast whip pan."),
  p("drone-fly", "Sobrevuelo de dron", "A smooth drone flyover."),
];

export const LENSES: Preset[] = [
  p("14mm", "14mm ultra gran angular", "14mm ultra-wide lens"),
  p("24mm", "24mm gran angular", "24mm wide lens"),
  p("35mm", "35mm", "35mm lens"),
  p("50mm", "50mm normal", "50mm lens"),
  p("85mm", "85mm retrato", "85mm portrait lens"),
  p("135mm", "135mm teleobjetivo", "135mm telephoto lens"),
  p("macro", "Macro", "macro lens"),
  p("fisheye", "Ojo de pez", "fisheye lens"),
];

export const FOCUS: Preset[] = [
  p("shallow", "Poca profundidad", "shallow depth of field with a soft background"),
  p("medium", "Media", "moderate depth of field"),
  p("deep", "Profunda", "deep focus, everything sharp"),
  p("rack", "Cambio de foco", "focus racks from foreground to background"),
];

export const MOODS: Preset[] = [
  p("tense", "Tenso", "tense"),
  p("calm", "Calmo", "calm"),
  p("joyful", "Alegre", "joyful"),
  p("melancholy", "Melancólico", "melancholic"),
  p("mysterious", "Misterioso", "mysterious"),
  p("romantic", "Romántico", "romantic"),
  p("eerie", "Siniestro", "eerie"),
  p("epic", "Épico", "epic"),
  p("playful", "Juguetón", "playful"),
  p("gritty", "Crudo", "gritty"),
];

export const ASPECTS = ["16:9", "21:9", "4:3", "1:1", "9:16"] as const;

/** Every list, keyed the way the API and the shot fields name them. */
export const CATALOG = {
  look: { filmStock: FILM_STOCKS, grade: GRADES, lensFamily: LENS_FAMILIES, lighting: LIGHTING_STYLES },
  shot: { size: SHOT_SIZES, angle: ANGLES, movement: MOVEMENTS, lens: LENSES, focus: FOCUS, lighting: LIGHTING_STYLES, mood: MOODS },
  aspects: ASPECTS,
};

export function presetById(list: Preset[], id: string | null | undefined): Preset | undefined {
  return id ? list.find((x) => x.id === id) : undefined;
}
