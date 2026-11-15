/** Effects: one tap, a fixed transformation applied to the member's own picture. */
import type { AppDef } from "../types";
import { app, photo, still } from "./helpers";

function videoEffect(id: string, name: string, pitch: string, tags: string[], action: string, added = "2026-10-01"): AppDef {
  return app({
    id, name, pitch, tags: ["effect", ...tags], category: "effect", added,
    modelId: "seedance-1-lite", open: ["aspect"], values: { aspect: "9:16", duration: 5, resolution: "720p" },
    inputs: [still("Tu foto", "Una persona, mascota u objeto, bien visible.")],
    template: `Starting from the image: ${action} Keep the subject recognisable.`,
  });
}

function imageEffect(id: string, name: string, pitch: string, tags: string[], look: string): AppDef {
  return app({
    id, name, pitch, tags: ["effect", ...tags], category: "effect",
    modelId: "nano-banana-2", values: { aspect: "1:1", resolution: "1K" },
    inputs: [photo("Tu foto")],
    template: `Transform the subject of the reference image into ${look} Keep their recognisable features.`,
  });
}

export const effectApps: AppDef[] = [
  videoEffect("levitate", "Levitación", "El sujeto de tu foto flota despacio y se despega del suelo.", ["float", "magic"], "the subject lifts gently off the ground and floats upward, clothes and hair drifting weightlessly."),
  videoEffect("melt", "Derretirse", "Todo se derrite despacio, como cera tibia.", ["surreal"], "the subject slowly melts like warm wax, dripping down into a glossy puddle."),
  videoEffect("turn-to-stone", "Convertirse en piedra", "Una ola de piedra avanza sobre el sujeto hasta cubrirlo.", ["transform"], "a wave of grey stone spreads over the subject until they become a still statue."),
  videoEffect("confetti-burst", "Estallido de confeti", "Todo estalla en una nube de confeti de colores.", ["party", "celebrate"], "the subject bursts joyfully into a swirling cloud of colourful confetti that drifts down.", "2026-11-02"),
  videoEffect("dust-away", "Convertirse en polvo", "Se deshace en polvo fino y luminoso que se lleva el viento.", ["dramatic"], "the subject breaks apart into fine glowing dust carried away by the wind."),
  videoEffect("hologram", "Holograma", "Parpadea y se transforma en un holograma azul de ciencia ficción.", ["sci-fi", "glitch"], "the subject flickers and turns into a translucent blue hologram with scan lines and glitches."),
  videoEffect("inflate", "Inflarse", "Se hincha como un globo de fiesta y sube dando tumbos.", ["funny"], "the subject inflates like a balloon, bobbing comically upward."),
  videoEffect("hero-flight", "Despegue de superhéroe", "Se agacha y sale disparado al cielo, como un superhéroe.", ["superhero", "action"], "the subject crouches and launches into the sky like a superhero, dust blasting outward."),
  videoEffect("fire-aura", "Aura de fuego", "Lo envuelve un remolino de llamas brillantes que no queman.", ["fire", "power"], "a swirling aura of bright flames rises around the subject without burning them."),
  videoEffect("earth-zoom", "Zoom hasta la órbita", "La cámara sube disparada desde el sujeto hasta el espacio.", ["camera", "space"], "the camera rockets straight up from the subject, through the clouds, to a view of the whole planet.", "2026-11-06"),
  videoEffect("underwater", "Bajo el agua", "La escena se inunda y el sujeto flota entre burbujas.", ["water", "dreamy"], "water fills the scene, the subject floats gently among bubbles and caustic light."),
  videoEffect("squish", "Aplastado", "Una mano gigante lo aplasta como masa blanda y después vuelve a su forma.", ["funny"], "a giant hand presses the subject flat like soft dough, then they pop back into shape."),
  imageEffect("clay-me", "Yo en plastilina", "Vos, convertido en una figura de plastilina hecha a mano.", ["clay", "3d"], "a hand-made stop-motion clay figure on a tiny set."),
  imageEffect("action-figure", "Figura de colección", "Vos, como muñeco coleccionable dentro de su caja.", ["toy", "collectible"], "a collectible action figure in a clear-window retail box with accessories beside it."),
  imageEffect("pet-portrait", "Retrato real de tu mascota", "Tu mascota como un retrato al óleo de la nobleza.", ["pet", "painting"], "a regal Renaissance oil portrait, wearing a velvet cape and a small crown, gilded frame."),
  imageEffect("pixel-hero", "Héroe pixelado", "Vos, como personaje de un juego retro.", ["game", "pixel"], "a 16-bit pixel art video game hero standing in a side-scrolling level."),
  imageEffect("plush", "Peluche", "Vos, como un peluche blandito.", ["toy", "cute"], "a soft, stitched plush toy sitting on a bed."),
];
