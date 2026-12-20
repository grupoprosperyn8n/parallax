/** Pieces shared by the WaveSpeed model files. */
import { opt } from "./helpers";
import type { CatalogEndpoint } from "./quote";
import type { MediaSlot } from "./types";
import { wavespeedPrices } from "./wavespeed-prices";

export const POLL = { interval: 5, statusPath: "data.status", success: ["completed"], failure: ["failed", "cancelled", "timeout", "deleted"] };

/** Every WaveSpeed endpoint has a price rule; an option the table does not cover answers null (unknown), never zero. */
export function endpoint(id: string, name: string, path: string): [string, CatalogEndpoint] {
  return [id, { provider: "wavespeed", platform: null, name, method: "POST", path, params: [], cost: null, async: POLL, usd: wavespeedPrices[id] ?? (() => null) }];
}

export const NEEDS_KEY = "Necesita tu clave de WaveSpeed (Configuración › Claves de IA).";

export const FRAMES = (id: "start" | "end", label: string, hint: string): MediaSlot =>
  id === "start"
    ? { id, label, hint, accept: ["image"], min: 0, max: 1 }
    : { id, label, hint, accept: ["image"], min: 0, max: 1, when: { "slot:start": "filled" } };

/** "auto" (take the shape from the first picture) is only offered while there is a picture to take it from. */
export const withAuto = (slot: string, values: string[], first: string) => [opt("auto", "Igual a la imagen", { when: { [`slot:${slot}`]: "filled" } }), opt(first), ...values.filter((v) => v !== first).map((v) => opt(v))];

export const VIDEO_PROMPT = { required: true, maxLength: 2500, placeholder: "Describí la toma: sujeto, acción, cámara, luz." };

/** A resolution option as the member reads it ("4k" is sent to WaveSpeed, "4K" is shown). */
export const res = (...values: string[]) => values.map((v) => opt(v, v.replace(/k$/, "K")));
