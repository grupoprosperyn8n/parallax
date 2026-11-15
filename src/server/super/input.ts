import "server-only";

import { badRequest } from "@/server/errors";
import { LLM_MODELS, type Mode } from "./config";
import { bool, idList, text } from "./util";

/** Request-body readers shared by the routes. Every field is checked here. */

export function readMessage(body: Record<string, unknown>) {
  const t = text(body.text, "Mensaje", 20_000);
  const fileIds = idList(body.fileIds, "fileIds", 10);
  if (!t && fileIds.length === 0) throw badRequest("Escribí un mensaje primero.");
  const mode = body.mode == null ? "ask" : body.mode;
  if (mode !== "ask" && mode !== "auto") throw badRequest('mode tiene que ser "ask" o "auto".');
  const model = body.model == null ? "auto" : body.model;
  if (typeof model !== "string" || !LLM_MODELS.some((m) => m.id === model)) throw badRequest("Modelo de asistente desconocido.");
  return { text: t || "(ver archivos adjuntos)", fileIds, mode: mode as Mode, model };
}

export function readChatPatch(body: Record<string, unknown>) {
  const out: { title?: string; pinned?: boolean; projectId?: string | null; skillIds?: string[] } = {};
  if (body.title !== undefined) out.title = text(body.title, "Título", 80, { required: true });
  if (body.pinned !== undefined) out.pinned = bool(body.pinned, "pinned");
  if (body.projectId !== undefined) {
    if (body.projectId !== null && typeof body.projectId !== "string") throw badRequest("projectId tiene que ser un id o null.");
    out.projectId = body.projectId as string | null;
  }
  if (body.skillIds !== undefined) out.skillIds = idList(body.skillIds, "skillIds", 10);
  return out;
}

export function readProject(body: Record<string, unknown>, partial: boolean) {
  return {
    name: body.name === undefined && partial ? undefined : text(body.name, "Nombre", 80, { required: true }),
    instructions: body.instructions === undefined && partial ? undefined : text(body.instructions, "Instrucciones", 8_000),
    fileIds: body.fileIds === undefined && partial ? undefined : idList(body.fileIds, "fileIds", 50),
  };
}

export function readSkill(body: Record<string, unknown>, partial: boolean) {
  return {
    name: body.name === undefined && partial ? undefined : text(body.name, "Nombre", 80, { required: true }),
    description: body.description === undefined && partial ? undefined : text(body.description, "Descripción", 300),
    instructions: body.instructions === undefined && partial ? undefined : text(body.instructions, "Instrucciones", 8_000, { required: true }),
  };
}
