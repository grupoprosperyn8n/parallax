import { ROUTES, type RouteSpec } from "./routes";

/** Builds the OpenAPI 3.1 document from the route table in `routes.ts`. */

type Schema = Record<string, unknown>;
const t = (type: string, description?: string, extra: Schema = {}): Schema => ({ type, ...(description ? { description } : {}), ...extra });
const nullable = (type: string, description?: string): Schema => ({ type: [type, "null"], ...(description ? { description } : {}) });

const FILE: Schema = {
  type: "object",
  properties: {
    id: t("string"),
    kind: t("string", "image | video | audio"),
    source: t("string", "generated | upload"),
    mime: t("string"),
    bytes: t("integer"),
    width: nullable("integer"),
    height: nullable("integer"),
    duration: nullable("number", "Seconds"),
    title: t("string"),
    generationId: nullable("string"),
    url: t("string", "Ruta de los bytes: /api/v1/files/{id}/content. Mandá la misma clave."),
    createdAt: t("integer", "milisegundos Unix"),
    cursor: t("integer", "Pasalo como `before` para traer la página siguiente."),
  },
};

const SUMMARY: Schema = {
  type: "object",
  properties: {
    id: t("string"),
    kind: t("string", "image | video | audio | music"),
    name: t("string"),
    vendor: t("string"),
    tagline: t("string"),
    status: t("string", "available | offline | soon"),
    statusNote: nullable("string"),
    output: t("string", "image | video | audio"),
    surfaces: t("array", undefined, { items: t("string") }),
    eta: t("integer", "Segundos típicos hasta obtener un resultado."),
  },
};

const SCHEMAS: Record<string, Schema> = {
  Error: {
    type: "object",
    properties: { error: { type: "object", properties: { code: t("string"), message: t("string", "Palabras simples, aptas para mostrarle a una persona.") }, required: ["code", "message"] } },
    required: ["error"],
  },
  ModelSummary: SUMMARY,
  Model: {
    allOf: [
      { $ref: "#/components/schemas/ModelSummary" },
      {
        type: "object",
        properties: {
          badges: t("array", undefined, { items: t("string") }),
          prompt: { type: ["object", "null"], description: "null cuando el modelo no acepta prompt.", properties: { required: t("boolean"), maxLength: t("integer") } },
          slots: t("array", "Ranuras de medios: { id, label, accept[], min, max, maxSeconds?, when? }", { items: t("object") }),
          controls: t("array", "Controles: select | slider | toggle | text, cada uno con id, label, default y sus límites", { items: t("object") }),
          batch: { type: "object", properties: { max: t("integer"), native: t("boolean") } },
        },
      },
    ],
  },
  Quote: {
    type: "object",
    properties: {
      modelId: t("string"),
      available: t("boolean"),
      credits: t("integer", "Total en milésimas de unidad."),
      perGeneration: t("integer", "Milésimas de unidad por generación."),
      generations: t("integer", "Generaciones que se encolarían."),
      resultsPerGeneration: t("integer"),
      exact: t("boolean", "false cuando la cotización es una estimación."),
      metered: t("boolean", "true cuando este es el máximo que puede costar."),
      estimated_usd: { type: ["number", "null"], description: "Sólo en modelos con tu clave de WaveSpeed: dólares estimados que se gastan en tu cuenta de WaveSpeed por todo el pedido, según su tabla publicada. null si no se conoce el valor para estas opciones (nunca 0). Es una estimación, no una factura." },
      estimated_usd_per_generation: { type: ["number", "null"], description: "Lo mismo, por cada generación." },
      values: t("object", "Los valores de los controles después de aplicar defaults y límites."),
      controls: t("array", "Ids de los controles que aplican a estos valores.", { items: t("string") }),
      missingInputs: t("array", "Ids de las ranuras que todavía necesitan archivos.", { items: t("string") }),
      promptMissing: t("boolean"),
      balance: t("integer", "Milésimas de unidad."),
      affordable: t("boolean"),
    },
  },
  Generation: {
    type: "object",
    properties: {
      id: t("string"),
      status: t("string", "queued | running | succeeded | failed | canceled"),
      kind: t("string"),
      output: t("string"),
      modelId: t("string"),
      modelName: t("string"),
      surface: t("string", "api, mcp o el estudio que la creó"),
      prompt: t("string"),
      values: t("object"),
      inputs: t("object", "{ slotId: [fileId] }"),
      count: t("integer", "Resultados que devuelve esta generación."),
      cost: t("integer", "Importe de la generación, en milésimas de unidad."),
      error: { type: ["object", "null"], properties: { code: t("string"), message: t("string") } },
      batchId: nullable("string"),
      eta: t("integer"),
      createdAt: t("integer"),
      startedAt: nullable("integer"),
      finishedAt: nullable("integer"),
      timings: t("object", "Solo en voces que devuelven tiempos: { timestamps (lo que mandó el proveedor), words: [{ word, start, end }] en segundos }."),
      files: t("array", undefined, { items: { $ref: "#/components/schemas/File" } }),
      cursor: t("integer"),
    },
  },
  File: FILE,
};

const ERRORS: Record<string, string> = {
  "400": "Entrada inválida (invalid_request).",
  "401": "Clave faltante, desconocida o revocada (unauthorized).",
  "402": "Sin cupo para esta generación (insufficient_credits).",
  "403": "A la clave le falta el permiso (forbidden).",
  "404": "No existe, o no es tuyo (not_found).",
  "409": "Conflicto: modelo no disponible, no cancelable, o un límite.",
  "422": "Idempotency-Key repetida con otro cuerpo (idempotency_mismatch).",
  "429": "Límite de pedidos (rate_limited) o demasiadas generaciones corriendo (too_many_jobs). Mirá Retry-After.",
};

function operation(id: string, r: RouteSpec): Schema {
  const params: Schema[] = [];
  for (const m of r.path.matchAll(/\{(\w+)\}/g)) params.push({ name: m[1], in: "path", required: true, schema: { type: "string" } });
  for (const q of r.query ?? []) params.push({ name: q.name, in: "query", required: false, schema: q.schema, description: q.description });
  for (const h of r.headers ?? []) params.push({ name: h.name, in: "header", required: false, schema: { type: "string" }, description: h.description });
  const errorRef = { content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } };
  const responses: Schema = {
    [r.method === "POST" && (id === "createGeneration" || id === "uploadFile") ? "201" : "200"]: {
      description: "OK",
      content: r.binary ? { "application/octet-stream": { schema: r.response } } : { "application/json": { schema: r.response } },
    },
  };
  for (const [code, description] of Object.entries(ERRORS)) responses[code] = { description, ...errorRef };
  const op: Schema = {
    operationId: id,
    summary: r.summary,
    ...(r.description ? { description: r.description } : {}),
    "x-scope": r.scope,
    security: [{ bearer: [] }],
    parameters: params,
    responses,
  };
  if (r.body) {
    op.requestBody = {
      required: true,
      content: "json" in r.body ? { "application/json": { schema: r.body.json } } : { "multipart/form-data": { schema: r.body.multipart } },
    };
  }
  return op;
}

export function openApiDocument(origin: string) {
  const paths: Record<string, Record<string, Schema>> = {};
  for (const [id, r] of Object.entries(ROUTES) as [string, RouteSpec][]) {
    (paths[r.path] ??= {})[r.method.toLowerCase()] = operation(id, r);
  }
  return {
    openapi: "3.1.0",
    info: {
      title: "API de Parallax",
      version: "1.0.0",
      description:
        "Creá imágenes, video y audio con Parallax desde tu propio código. Autenticá con `Authorization: Bearer <key>`; creá claves en tu cuenta. " +
        "Los importes van en milésimas de unidad (1000 = 1 unidad). Las fechas son milisegundos Unix. Toda respuesta trae X-RateLimit-Limit, X-RateLimit-Remaining y X-RateLimit-Reset.",
    },
    servers: [{ url: `${origin}/api` }],
    components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } }, schemas: SCHEMAS },
    paths,
  };
}
