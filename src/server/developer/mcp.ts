import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { ApiError } from "../errors";
import { sameOrigin } from "../origin";
import { errorResponse, logRequest, missingScope, openKey, rateHeaders, rateLimited, type RateState } from "./api";
import type { KeyAuth, Scope } from "./keys";
import { balanceOut, createGeneration, findModel, getGeneration, listFiles, listGenerations, listModels, modelDetail, quoteDraft } from "./service";

/**
 * The Model Context Protocol over Streamable HTTP, JSON-RPC 2.0, written by hand.
 *
 * Dual-era, as the 2026-07-28 revision allows:
 *  - modern clients send protocol version, method and tool name in `_meta` and in the
 *    `MCP-Protocol-Version`, `Mcp-Method` and `Mcp-Name` headers, with no handshake;
 *  - legacy clients (2025-03-26 to 2025-11-25) call `initialize` first.
 * The server is stateless either way: no sessions, no GET stream, one JSON answer per POST.
 */

export const MODERN_VERSIONS = ["2026-07-28"];
export const LEGACY_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const SUPPORTED = [...MODERN_VERSIONS, ...LEGACY_VERSIONS];
const SERVER_INFO = { name: "parallax", title: "Parallax", version: "1.0.0" };
const INSTRUCTIONS =
  "Parallax hace imágenes, video y audio. Llamá a list_models para encontrar un modelo, get_model para ver sus controles y ranuras de medios, " +
  "quote para consultar el precio y después generate. Las generaciones corren en segundo plano: consultá get_generation hasta que el estado sea " +
  "succeeded o failed. Los precios van en milicréditos (1000 = 1 crédito).";

type Json = Record<string, unknown>;
type Id = string | number | null;

const rpcError = (id: Id, code: number, message: string, data?: unknown) => ({ jsonrpc: "2.0", id, error: data === undefined ? { code, message } : { code, message, data } });

/* ---------------------------------- tools ---------------------------------- */

const s = (description: string): Json => ({ type: "string", description });
const draftSchema: Json = {
  type: "object",
  properties: {
    modelId: s("Un id de modelo de list_models."),
    prompt: s("Qué querés generar."),
    values: { type: "object", description: "Valores de los controles por id, según get_model. Los que falten usan los valores por defecto.", additionalProperties: true },
    inputs: { type: "object", description: "Ranuras de medios: { slotId: [fileId] }. Los ids de archivo salen de list_files.", additionalProperties: { type: "array", items: { type: "string" } } },
    count: { type: "integer", minimum: 1, description: "Cuántos resultados." },
  },
  required: ["modelId"],
};
const page: Json = {
  limit: { type: "integer", minimum: 1, maximum: 50, description: "Cuántos, del más nuevo al más viejo. Por defecto 20." },
  before: { type: "integer", description: "El cursor del último ítem que ya viste." },
};

interface Tool {
  name: string;
  title: string;
  description: string;
  scope: Scope;
  inputSchema: Json;
  readOnly: boolean;
  run(auth: KeyAuth, args: Json): { out: Json; credits?: number };
}

const num = (v: unknown, fallback: number, min: number, max: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const optStr = (v: unknown) => (typeof v === "string" && v ? v : null);

const TOOLS: Tool[] = [
  {
    name: "list_models",
    title: "Listá los modelos",
    description: "Lista los modelos que Parallax puede correr. Filtrá por tipo: imagen, video, audio o música.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["image", "video", "audio", "music"] } } },
    run: (a, args) => ({ out: { models: listModels({ kind: optStr(args.kind), available: true }, a.user.id) } }),
  },
  {
    name: "get_model",
    title: "Ver un modelo",
    description: "Un modelo con sus controles (y sus valores permitidos) y sus ranuras de medios.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: { modelId: s("El id del modelo.") }, required: ["modelId"] },
    run: (a, args) => ({ out: { model: modelDetail(findModel(args.modelId), a.user.id) } }),
  },
  {
    name: "quote",
    title: "Cotizá una generación",
    description: "Cotiza una generación sin correrla y dice si el saldo alcanza.",
    scope: "read",
    readOnly: true,
    inputSchema: draftSchema,
    run: (a, args) => ({ out: quoteDraft(a.user, args) }),
  },
  {
    name: "generate",
    title: "Generá",
    description: "Arranca una generación y gasta créditos. Devuelve al toque con estado queued; consultá get_generation para el resultado.",
    scope: "generate",
    readOnly: false,
    inputSchema: draftSchema,
    run: (a, args) => {
      const r = createGeneration(a.user, a.key.id, args, { surface: "mcp" });
      return { out: { generations: r.generations }, credits: r.held };
    },
  },
  {
    name: "get_generation",
    title: "Ver una generación",
    description: "Una generación: su estado y, si salió bien, los enlaces a sus archivos.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: { id: s("El id de la generación.") }, required: ["id"] },
    run: (a, args) => ({ out: { generation: getGeneration(a.user.id, String(args.id ?? "")) } }),
  },
  {
    name: "list_generations",
    title: "Listá las generaciones",
    description: "Generaciones recientes, de la más nueva a la más vieja.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: { status: { type: "string", enum: ["active", "all"] }, kind: { type: "string", enum: ["image", "video", "audio", "music"] }, ...page } },
    run: (a, args) => ({
      out: { generations: listGenerations(a.user.id, { status: optStr(args.status), kind: optStr(args.kind), limit: num(args.limit, 20, 1, 50), before: num(args.before, 0, 0, Number.MAX_SAFE_INTEGER) || undefined }) },
    }),
  },
  {
    name: "list_files",
    title: "Listá los archivos",
    description: "Archivos subidos y generados, del más nuevo al más viejo. Usá un id de archivo en los inputs de una generación.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["image", "video", "audio"] }, source: { type: "string", enum: ["generated", "upload"] }, ...page } },
    run: (a, args) => ({
      out: { files: listFiles(a.user.id, { kind: optStr(args.kind), source: optStr(args.source), limit: num(args.limit, 20, 1, 50), before: num(args.before, 0, 0, Number.MAX_SAFE_INTEGER) || undefined }) },
    }),
  },
  {
    name: "get_balance",
    title: "Consultá el balance",
    description: "El saldo de créditos (en milicréditos y formateado) y el plan.",
    scope: "read",
    readOnly: true,
    inputSchema: { type: "object", properties: {} },
    run: (a) => ({ out: balanceOut(a.user) }),
  },
];

export const toolList = () =>
  TOOLS.map((t) => ({
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: { readOnlyHint: t.readOnly, destructiveHint: false, openWorldHint: false },
  }));

/* -------------------------------- transport -------------------------------- */

/** Decodes the `=?base64?...?=` header form. */
function headerValue(v: string | null): string | null {
  if (v == null) return null;
  const m = /^=\?base64\?(.*)\?=$/.exec(v);
  return m ? Buffer.from(m[1], "base64").toString("utf8") : v;
}

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function handleMcp(req: NextRequest, authorization: string | null): Promise<Response> {
  if (!sameOrigin(req)) return json(rpcError(null, -32000, "Se rechazó una petición de otro sitio."), 403);

  let auth: KeyAuth;
  let rate: RateState;
  try {
    ({ auth, rate } = openKey(authorization));
  } catch (err) {
    const res = errorResponse(err);
    res.headers.set("WWW-Authenticate", 'Bearer realm="parallax"');
    return res;
  }
  if (!rate.allowed) {
    const res = errorResponse(rateLimited());
    rateHeaders(res, rate);
    return res;
  }

  let label = "/mcp";
  let credits = 0;
  const res = await (async (): Promise<Response> => {
    let msg: unknown;
    try {
      msg = JSON.parse(await req.text());
    } catch {
      return json(rpcError(null, -32700, "Error de parseo"), 400);
    }
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return json(rpcError(null, -32600, "Mandá un solo mensaje JSON-RPC por pedido."), 400);
    const m = msg as Json;
    if (m.jsonrpc !== "2.0") return json(rpcError(null, -32600, "Pedido inválido"), 400);
    const hasId = "id" in m && (typeof m.id === "string" || typeof m.id === "number");
    if (typeof m.method !== "string") return hasId || "result" in m || "error" in m ? new Response(null, { status: 202 }) : json(rpcError(null, -32600, "Pedido inválido"), 400);
    if (!hasId) return new Response(null, { status: 202 }); // a notification: nothing to answer
    const id = m.id as Id;
    const method = m.method;
    const params = (m.params && typeof m.params === "object" && !Array.isArray(m.params) ? m.params : {}) as Json;
    label = `/mcp ${method}`;

    if (method === "initialize") {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const version = LEGACY_VERSIONS.includes(asked) ? asked : LEGACY_VERSIONS[0];
      return json({ jsonrpc: "2.0", id, result: { protocolVersion: version, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS } });
    }

    // Which era is this request from?
    const meta = (params._meta && typeof params._meta === "object" ? params._meta : {}) as Json;
    const metaVersion = typeof meta["io.modelcontextprotocol/protocolVersion"] === "string" ? (meta["io.modelcontextprotocol/protocolVersion"] as string) : null;
    const headerVersion = req.headers.get("mcp-protocol-version");
    const modern = metaVersion !== null;
    if (modern) {
      if (!SUPPORTED.includes(metaVersion) || !MODERN_VERSIONS.includes(metaVersion)) {
        return json(rpcError(id, -32022, "Versión de protocolo no soportada", { supported: SUPPORTED, requested: metaVersion }), 400);
      }
      if (headerVersion !== metaVersion) return json(rpcError(id, -32020, "Header incompatible: MCP-Protocol-Version tiene que coincidir con la versión de protocolo del pedido."), 400);
      if (req.headers.get("mcp-method") !== method) return json(rpcError(id, -32020, "Header incompatible: Mcp-Method tiene que coincidir con el método del pedido."), 400);
      if (method === "tools/call" && headerValue(req.headers.get("mcp-name")) !== params.name) {
        return json(rpcError(id, -32020, "Header incompatible: Mcp-Name tiene que coincidir con el nombre de la tool."), 400);
      }
    } else if (headerVersion && !LEGACY_VERSIONS.includes(headerVersion)) {
      return json(rpcError(id, -32022, "Versión de protocolo no soportada", { supported: SUPPORTED, requested: headerVersion }), 400);
    }
    const ok = (result: Json) => json({ jsonrpc: "2.0", id, result: modern ? { resultType: "complete", ...result } : result });

    switch (method) {
      case "ping":
        return ok({});
      case "server/discover":
        return ok({
          supportedVersions: SUPPORTED,
          capabilities: { tools: { listChanged: false } },
          _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO },
          instructions: INSTRUCTIONS,
        });
      case "tools/list":
        return ok({ tools: toolList() });
      case "tools/call": {
        const tool = TOOLS.find((t) => t.name === params.name);
        if (!tool) return json(rpcError(id, -32602, `Tool desconocida: ${String(params.name).slice(0, 80)}`));
        label = `/mcp tools/call ${tool.name}`;
        const args = (params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments) ? params.arguments : {}) as Json;
        try {
          if (!auth.key.scopes.includes(tool.scope)) throw missingScope(tool.scope);
          const r = tool.run(auth, args);
          credits = r.credits ?? 0;
          return ok({ content: [{ type: "text", text: JSON.stringify(r.out) }], structuredContent: r.out, isError: false });
        } catch (err) {
          if (!(err instanceof ApiError)) {
            console.error("[mcp] tool failed:", err instanceof Error ? (err.stack ?? err.message) : err);
          }
          // Tool failures go back to the model as a result it can read and act on.
          const e = err instanceof ApiError ? { code: err.code, message: err.message } : { code: "server_error", message: "Algo falló de nuestro lado." };
          return ok({ content: [{ type: "text", text: e.message }], structuredContent: { error: e }, isError: true });
        }
      }
      default:
        return json(rpcError(id, -32601, "Método no encontrado"), modern ? 404 : 200);
    }
  })();
  rateHeaders(res, rate);
  logRequest(auth, "POST", label.slice(0, 120), res.status, credits);
  return res;
}
