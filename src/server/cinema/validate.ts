import "server-only";

import { getModel, type ModelDef } from "@/registry";
import { badRequest } from "@/server/errors";
import type { Preset } from "./presets";

/** Small readers for request bodies. Every field is checked for type and length here. */

export function text(body: Record<string, unknown>, field: string, label: string, max: number): string | undefined {
  const v = body[field];
  if (v === undefined) return undefined;
  if (v === null) return "";
  if (typeof v !== "string") throw badRequest(`${label} tiene que ser texto.`);
  const t = v.trim();
  if (t.length > max) throw badRequest(`Mantené ${label.toLowerCase()} por debajo de ${max} caracteres.`);
  return t;
}

export function requiredText(body: Record<string, unknown>, field: string, label: string, max: number): string {
  const t = text(body, field, label, max);
  if (!t) throw badRequest(`Poné ${label.toLowerCase()}.`);
  return t;
}

/** A preset id from `list`, or "" to clear. */
export function preset(body: Record<string, unknown>, field: string, label: string, list: Preset[]): string | undefined {
  const v = body[field];
  if (v === undefined) return undefined;
  if (v === null || v === "") return "";
  if (typeof v !== "string" || !list.some((x) => x.id === v)) throw badRequest(`Esa opción de ${label.toLowerCase()} no existe.`);
  return v;
}

export function idList(body: Record<string, unknown>, field: string, label: string, max: number): string[] | undefined {
  const v = body[field];
  if (v === undefined) return undefined;
  if (v === null) return [];
  if (!Array.isArray(v) || v.length > max || v.some((x) => typeof x !== "string" || x.length > 64)) {
    throw badRequest(`La lista de ${label.toLowerCase()} no puede pasar de ${max} ids.`);
  }
  return [...new Set(v as string[])];
}

/** Can make a still for a shot. */
export function isStillModel(m: ModelDef | undefined): m is ModelDef {
  return !!m && m.output === "image" && m.status === "available" && !!m.prompt;
}

/** Can take a start frame: used to animate a still. */
export function canAnimate(m: ModelDef | undefined): m is ModelDef {
  return !!m && m.output === "video" && m.status === "available" && !!m.prompt && m.slots.some((s) => s.id === "start");
}

/** Can make video from words alone. */
export function canTextToVideo(m: ModelDef | undefined): m is ModelDef {
  return !!m && m.output === "video" && m.status === "available" && !!m.prompt && m.slots.every((s) => s.min === 0);
}

export function isMotionModel(m: ModelDef | undefined): m is ModelDef {
  return canAnimate(m) || canTextToVideo(m);
}

export function stillModel(id: unknown): ModelDef {
  const m = getModel(typeof id === "string" ? id : null);
  if (!isStillModel(m)) throw badRequest("Elegí un modelo de imagen para las tomas fijas.");
  return m;
}

export function motionModel(id: unknown): ModelDef {
  const m = getModel(typeof id === "string" ? id : null);
  if (!isMotionModel(m)) throw badRequest("Elegí un modelo de video para el movimiento.");
  return m;
}
