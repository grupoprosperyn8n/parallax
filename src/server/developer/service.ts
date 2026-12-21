import "server-only";

import { createHash } from "node:crypto";
import { SITE_ACCESS, concurrencyLimit, formatCredits } from "@/config/economy";
import { inputSecondsOfIds } from "../own-price";
import { accessNote, getModel, models, quoteJob, resolveValues, visibleControls, visibleSlots, type Filled, type Kind, type ModelDef } from "@/registry";
import { listAssets, ownedAsset, saveAsset, UPLOAD_LIMIT, type AssetRow } from "../assets";
import type { User } from "../auth";
import { balance, creditsEnforced } from "../credits";
import { get, parseJson, run } from "../db";
import { ApiError, badRequest, notFound } from "../errors";
import { keysHeld } from "../providers/keys";
import { getJob, listJobs, removeJob, submitJobs, type Job } from "../jobs";

/**
 * What the public API and the MCP tools do. Both call these, so the two stay the same.
 * Shapes here are the public contract: no provider endpoints, request bodies or costs.
 */

export const KINDS = ["image", "video", "audio", "music"] as const;
export const FILE_KINDS = ["image", "video", "audio"] as const;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/* --------------------------------- models --------------------------------- */

/**
 * A model that runs only on the member's own provider key shows as offline, with a pointer to
 * Configuración, until they save that key. The response shapes do not change.
 */
export function seenBy(m: ModelDef, userId?: string): ModelDef {
  if (!userId || m.status !== "available" || (!m.requires && !m.retiredWithKey)) return m;
  const note = accessNote(m, keysHeld(userId));
  return note ? { ...m, status: "offline", statusNote: note } : m;
}

export function modelSummary(m: ModelDef) {
  return {
    id: m.id,
    kind: m.kind,
    name: m.name,
    vendor: m.vendor,
    tagline: m.tagline,
    status: m.status,
    statusNote: m.statusNote ?? null,
    output: m.output,
    surfaces: m.surfaces,
    eta: m.eta,
  };
}

/** Everything needed to fill a draft. `build` stays on the server. */
export function modelDetail(m: ModelDef, userId?: string) {
  return {
    ...modelSummary(seenBy(m, userId)),
    badges: m.badges ?? [],
    prompt: m.prompt,
    slots: m.slots,
    controls: m.controls,
    batch: m.batch,
  };
}

export function listModels(f: { kind?: string | null; available?: boolean }, userId?: string) {
  const kind = f.kind ? KINDS.find((k) => k === f.kind) : undefined;
  if (f.kind && !kind) throw badRequest("Tipo desconocido. Usá image, video, audio o music.");
  return models
    .map((m) => seenBy(m, userId))
    .filter((m) => (!kind || m.kind === kind) && (!f.available || m.status === "available"))
    .map(modelSummary);
}

export function findModel(id: unknown): ModelDef {
  const m = typeof id === "string" ? getModel(id) : undefined;
  if (!m) throw notFound("Ese modelo no existe.");
  return m;
}

/* ---------------------------------- quote --------------------------------- */

/** Prices a draft with the same registry code the server uses at submit. Nothing is queued. */
export function quoteDraft(user: User, body: Record<string, unknown>) {
  const model = getModel(typeof body.modelId === "string" ? body.modelId : null);
  if (!model) throw badRequest("Elegí un modelo primero.");
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (model.prompt && prompt.length > model.prompt.maxLength) throw badRequest(`Mantené el prompt por debajo de ${model.prompt.maxLength.toLocaleString("en-US")} caracteres.`);
  const filled: Filled = {};
  if (body.inputs !== undefined) {
    if (!isRecord(body.inputs)) throw badRequest("inputs tiene que ser un objeto de listas de ids de archivo.");
    for (const slot of model.slots) {
      const ids = body.inputs[slot.id];
      if (ids == null) continue;
      if (!Array.isArray(ids) || ids.length > 20) throw badRequest(`"${slot.label}" tiene que ser una lista de ids de archivo.`);
      if (ids.length) filled[slot.id] = ids.length;
    }
  }
  const raw = isRecord(body.values) ? body.values : null;
  const values = resolveValues(model, raw, filled);
  const q = quoteJob(model, { prompt, values, filled, count: Math.floor(Number(body.count)) || 1, inputSeconds: inputSecondsOfIds(user.id, model, isRecord(body.inputs) ? body.inputs : null) });
  const have = balance(user.id);
  const missing = visibleSlots(model, values, filled)
    .filter((s) => (filled[s.id] ?? 0) < s.min)
    .map((s) => s.id);
  return {
    modelId: model.id,
    available: seenBy(model, user.id).status === "available",
    credits: q.millicredits,
    perGeneration: q.perJob,
    generations: q.jobs,
    resultsPerGeneration: q.perJobCount,
    exact: q.exact,
    metered: q.metered,
    // New and optional. Only models that run on the member's own WaveSpeed key carry it: the estimated US$
    // their WaveSpeed account pays for this draft (null when the price for these options is not known).
    ...(q.estimatedUsd === undefined
      ? {}
      : { estimated_usd: q.estimatedUsd === null ? null : Math.round(q.estimatedUsd * q.jobs * 1e6) / 1e6, estimated_usd_per_generation: q.estimatedUsd }),
    values,
    controls: visibleControls(model, values, filled).map((c) => c.id),
    missingInputs: missing,
    promptMissing: Boolean(model.prompt?.required && !prompt),
    balance: have,
    affordable: !creditsEnforced() || have >= q.millicredits,
  };
}

/* ---------------------------------- files --------------------------------- */

export function fileOut(r: AssetRow) {
  return {
    id: r.id,
    kind: r.kind,
    source: r.source,
    mime: r.mime,
    bytes: r.bytes,
    width: r.width,
    height: r.height,
    duration: r.duration,
    title: r.title,
    generationId: r.job_id,
    url: `/api/v1/files/${r.id}/content`,
    createdAt: r.created_at,
    cursor: r.seq,
  };
}

export function listFiles(userId: string, f: { kind?: string | null; source?: string | null; limit: number; before?: number }) {
  const kind = f.kind ? FILE_KINDS.find((k) => k === f.kind) : undefined;
  if (f.kind && !kind) throw badRequest("Tipo desconocido. Usá image, video o audio.");
  const source = f.source === "generated" || f.source === "upload" ? f.source : undefined;
  if (f.source && !source) throw badRequest("Origen desconocido. Usá generated o upload.");
  return listAssets(userId, { kind, source, limit: f.limit, before: f.before }).map(fileOut);
}

export const getFile = (userId: string, id: string) => fileOut(ownedAsset(userId, id));

export const LARGEST_UPLOAD = Math.max(...Object.values(UPLOAD_LIMIT));

export async function uploadFile(userId: string, file: File) {
  if (file.size > LARGEST_UPLOAD) throw new ApiError(413, "invalid_request", "Ese archivo es demasiado grande.");
  const row = await saveAsset({ userId, bytes: Buffer.from(await file.arrayBuffer()), source: "upload", title: file.name.slice(0, 200) });
  return fileOut(row);
}

/* ------------------------------- generations ------------------------------ */

export function generationOut(j: Job) {
  return {
    id: j.id,
    status: j.status,
    kind: j.kind,
    output: j.output,
    modelId: j.modelId,
    modelName: j.modelName,
    surface: j.surface,
    prompt: j.prompt,
    values: j.params,
    inputs: j.inputs,
    count: j.count,
    cost: j.cost,
    error: j.error,
    batchId: j.batchId,
    eta: j.eta,
    createdAt: j.createdAt,
    startedAt: j.startedAt,
    finishedAt: j.finishedAt,
    // Character timings of a voice that returns them (ElevenLabs v3 with timings): what the provider sent, and the same word by word.
    ...(j.meta.timestamps !== undefined || j.meta.words !== undefined ? { timings: { timestamps: j.meta.timestamps ?? null, words: j.meta.words ?? [] } } : {}),
    files: j.assets.map((a) => ({
      id: a.id,
      kind: a.kind,
      source: a.source,
      mime: a.mime,
      bytes: a.bytes,
      width: a.width,
      height: a.height,
      duration: a.duration,
      title: a.title,
      generationId: j.id,
      url: `/api/v1/files/${a.id}/content`,
      createdAt: a.createdAt,
      cursor: a.cursor,
    })),
    cursor: j.cursor,
  };
}
export type Generation = ReturnType<typeof generationOut>;

const IDEM_TTL = 86_400_000;

/**
 * Queues a generation for a key. With an idempotency key, a repeat of the same request
 * within 24 hours answers with the first result; a different body under the same key is refused.
 * Everything from the lookup to the insert runs without awaiting, so two requests cannot both pass.
 */
export function createGeneration(
  user: User,
  keyId: string,
  body: Record<string, unknown>,
  opts: { surface: "api" | "mcp"; idempotencyKey?: string | null },
): { generations: Generation[]; replayed: boolean; held: number } {
  const input = { modelId: body.modelId, prompt: body.prompt, values: body.values, inputs: body.inputs, count: body.count };
  const idem = opts.idempotencyKey?.trim();
  if (idem !== undefined && idem !== null && (idem.length === 0 || idem.length > 200)) throw badRequest("Idempotency-Key tiene que tener entre 1 y 200 caracteres.");
  const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  if (idem) {
    run("DELETE FROM dev_idempotency WHERE created_at < ?", Date.now() - IDEM_TTL);
    const seen = get<{ request_hash: string; job_ids: string }>("SELECT request_hash, job_ids FROM dev_idempotency WHERE key_id = ? AND idem_key = ?", keyId, idem);
    if (seen) {
      if (seen.request_hash !== hash) throw new ApiError(422, "idempotency_mismatch", "Esa Idempotency-Key ya se usó con otro pedido.");
      const ids = parseJson<string[]>(seen.job_ids, []);
      return { generations: ids.map((id) => generationOut(getJob(user.id, id))), replayed: true, held: 0 };
    }
  }
  const jobs = submitJobs(user, { ...input, surface: opts.surface, meta: { apiKeyId: keyId } });
  if (idem) {
    run(
      "INSERT INTO dev_idempotency (key_id, idem_key, user_id, request_hash, job_ids, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      keyId,
      idem,
      user.id,
      hash,
      JSON.stringify(jobs.map((j) => j.id)),
      Date.now(),
    );
  }
  return { generations: jobs.map(generationOut), replayed: false, held: jobs.reduce((n, j) => n + j.cost, 0) };
}

export function listGenerations(userId: string, f: { status?: string | null; kind?: string | null; limit: number; before?: number }) {
  const kind = f.kind ? KINDS.find((k) => k === f.kind) : undefined;
  if (f.kind && !kind) throw badRequest("Tipo desconocido. Usá image, video, audio o music.");
  return listJobs(userId, { status: f.status === "active" ? "active" : "all", kind: kind as Kind | undefined, limit: f.limit, before: f.before }).map(generationOut);
}

export const getGeneration = (userId: string, id: string) => generationOut(getJob(userId, id));

/** Cancels a queued generation. Running or finished ones answer 409 and are left alone. */
export function cancelGeneration(userId: string, id: string) {
  const job = getJob(userId, id);
  if (job.status !== "queued") {
    throw new ApiError(409, "not_cancelable", job.status === "running" ? "Esta ya está corriendo y no se puede cancelar." : "Esta ya terminó.");
  }
  // removeJob cancels a queued job and returns its credits; a job that started meanwhile answers 409.
  removeJob(userId, id);
  const row = get<{ status: string }>("SELECT status FROM jobs WHERE id = ? AND user_id = ?", id, userId);
  return { generation: { ...generationOut(job), status: row?.status ?? "canceled", files: [] }, balance: balance(userId) };
}

/* --------------------------------- balance -------------------------------- */

export function balanceOut(user: User) {
  const b = balance(user.id);
  return { balance: b, credits: formatCredits(Math.max(0, b)), plan: { ...SITE_ACCESS, concurrency: concurrencyLimit() } };
}
