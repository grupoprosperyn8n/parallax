import type { Scope } from "./keys";

/**
 * The one table of public API routes. The route files look their entry up by id
 * (`apiRoute("listModels", ...)`), and `openapi.ts` builds the OpenAPI document from
 * it, so the served spec and the real routes cannot drift apart.
 */

type Schema = Record<string, unknown>;

export interface RouteSpec {
  method: "GET" | "POST";
  /** OpenAPI path template, relative to /api. */
  path: string;
  scope: Scope;
  summary: string;
  description?: string;
  query?: { name: string; schema: Schema; description: string }[];
  /** `json` body schema, or `multipart` for uploads. */
  body?: { json: Schema } | { multipart: Schema };
  /** Extra request headers worth documenting. */
  headers?: { name: string; description: string }[];
  /** Name of a component schema the 200 answer uses. */
  response: Schema;
  /** True when the 200 answer is the raw file rather than JSON. */
  binary?: boolean;
}

const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` });
const str = (description: string, extra: Schema = {}): Schema => ({ type: "string", description, ...extra });
const int = (description: string, extra: Schema = {}): Schema => ({ type: "integer", description, ...extra });
const obj = (properties: Record<string, Schema>, required: string[] = []): Schema => ({ type: "object", properties, required });
const list = (key: string, item: string, more: Record<string, Schema> = {}) => obj({ [key]: { type: "array", items: ref(item) }, ...more }, [key]);
const pageQuery = (max: number) => [
  { name: "limit", schema: { type: "integer", minimum: 1, maximum: max }, description: `Tamaño de página, 1 a ${max}.` },
  { name: "before", schema: { type: "integer" }, description: "El `cursor` del último ítem de la página anterior." },
];

const draft = obj(
  {
    modelId: str("Un id de modelo de GET /v1/models."),
    prompt: str("El prompt. Obligatorio cuando `prompt.required` del modelo es true."),
    values: { type: "object", description: "Valores de los controles por id. Los valores faltantes o inválidos caen al default del control.", additionalProperties: true },
    inputs: { type: "object", description: "Ranuras de medios: `{ slotId: [fileId, ...] }`. Los archivos tienen que ser del dueño de la clave.", additionalProperties: { type: "array", items: { type: "string" } } },
    count: int("Cuántos resultados. Se recorta al `batch.max` del modelo."),
  },
  ["modelId"],
);

export const ROUTES = {
  listModels: {
    method: "GET",
    path: "/v1/models",
    scope: "read",
    summary: "Listá los modelos",
    query: [
      { name: "kind", schema: { type: "string", enum: ["image", "video", "audio", "music"] }, description: "Sólo modelos de este tipo." },
      { name: "available", schema: { type: "string", enum: ["1"] }, description: "Sólo modelos que pueden correr ahora." },
    ],
    response: list("models", "ModelSummary"),
  },
  getModel: {
    method: "GET",
    path: "/v1/models/{id}",
    scope: "read",
    summary: "Un modelo con sus controles y ranuras de medios",
    response: obj({ model: ref("Model") }, ["model"]),
  },
  quote: {
    method: "POST",
    path: "/v1/quote",
    scope: "read",
    summary: "Cotizá un borrador sin ejecutarlo",
    description: "Mismo cuerpo que POST /v1/generations. No se encola nada ni se mueven créditos. Los ids de archivo en `inputs` sólo se cuentan.",
    body: { json: draft },
    response: ref("Quote"),
  },
  createGeneration: {
    method: "POST",
    path: "/v1/generations",
    scope: "generate",
    summary: "Arrancá una generación",
    description: "Valida, cotiza y encola el borrador, reteniendo sus créditos. Devuelve una generación por resultado, salvo que el modelo devuelva varios resultados por llamada.",
    body: { json: draft },
    headers: [{ name: "Idempotency-Key", description: "Hasta 200 caracteres. Si repetís un pedido con la misma clave dentro de 24 horas, devuelve la primera respuesta en vez de arrancar de nuevo." }],
    response: list("generations", "Generation", { balance: int("Balance después de la retención, en milicréditos.") }),
  },
  listGenerations: {
    method: "GET",
    path: "/v1/generations",
    scope: "read",
    summary: "Listá las generaciones, de la más nueva a la más vieja",
    query: [
      { name: "status", schema: { type: "string", enum: ["active", "all"] }, description: "`active` es sólo en cola y corriendo." },
      { name: "kind", schema: { type: "string", enum: ["image", "video", "audio", "music"] }, description: "Sólo de este tipo." },
      ...pageQuery(100),
    ],
    response: list("generations", "Generation"),
  },
  getGeneration: {
    method: "GET",
    path: "/v1/generations/{id}",
    scope: "read",
    summary: "Una generación con sus archivos de resultado",
    response: obj({ generation: ref("Generation") }, ["generation"]),
  },
  cancelGeneration: {
    method: "POST",
    path: "/v1/generations/{id}/cancel",
    scope: "generate",
    summary: "Cancelá una generación en cola y devolvé sus créditos",
    response: obj({ generation: ref("Generation"), balance: int("Balance después de la devolución, en milicréditos.") }, ["generation", "balance"]),
  },
  uploadFile: {
    method: "POST",
    path: "/v1/files",
    scope: "generate",
    summary: "Subí un archivo para usarlo como entrada",
    body: { multipart: obj({ file: { type: "string", format: "binary" } }, ["file"]) },
    response: obj({ file: ref("File") }, ["file"]),
  },
  listFiles: {
    method: "GET",
    path: "/v1/files",
    scope: "read",
    summary: "Listá los archivos, del más nuevo al más viejo",
    query: [
      { name: "kind", schema: { type: "string", enum: ["image", "video", "audio"] }, description: "Sólo de este tipo." },
      { name: "source", schema: { type: "string", enum: ["generated", "upload"] }, description: "Sólo archivos generados o sólo subidos." },
      ...pageQuery(200),
    ],
    response: list("files", "File"),
  },
  getFile: {
    method: "GET",
    path: "/v1/files/{id}",
    scope: "read",
    summary: "El registro de un archivo",
    response: obj({ file: ref("File") }, ["file"]),
  },
  getFileContent: {
    method: "GET",
    path: "/v1/files/{id}/content",
    scope: "read",
    summary: "Los bytes del archivo. Respeta Range.",
    response: { type: "string", format: "binary" },
    binary: true,
  },
  getBalance: {
    method: "GET",
    path: "/v1/balance",
    scope: "read",
    summary: "Balance de créditos y plan",
    response: obj({ balance: int("Milicréditos."), credits: str("El balance formateado en créditos enteros."), plan: obj({ id: str("Id del plan"), name: str("Nombre del plan"), concurrency: int("Generaciones que pueden correr a la vez.") }) }),
  },
} satisfies Record<string, RouteSpec>;

export type RouteId = keyof typeof ROUTES;
