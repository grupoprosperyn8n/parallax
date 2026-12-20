/**
 * Why a model cannot be used by this member right now, or null. Shared by the server (which refuses
 * and which lists models as offline) and the browser (which shows them as unavailable), so both agree.
 */
import { VEO_RETIRED_NOTE } from "./google";
import type { ModelDef } from "./types";

export type KeysHeld = { google?: boolean; wavespeed?: boolean };

const NAMES = { google: "Google", wavespeed: "WaveSpeed" } as const;

export function accessNote(model: ModelDef, have: KeysHeld): string | null {
  if (model.retiredWithKey && have[model.retiredWithKey]) return VEO_RETIRED_NOTE;
  if (model.requires && !have[model.requires]) return `Necesita tu clave de ${NAMES[model.requires]}. Guardala en Configuración › Claves de IA.`;
  return null;
}
