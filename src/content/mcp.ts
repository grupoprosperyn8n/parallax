/**
 * Words and lists for the MCP page (/mcp) and the developer console (/developer).
 * The facts (tool names, scopes, arguments, the server address) come from
 * docs/api/developer.md. Layout comes from the design; every word here is ours.
 */
import { brand } from "@/config/brand";

/** The four ways to connect, shown as the tab bar under the nav and in the connect panel. */
export type ClientId = "config" | "terminal" | "python" | "other";

export const clients: { id: ClientId; label: string; blurb: string }[] = [
  { id: "config", label: "Archivo de configuración", blurb: "Para asistentes de escritorio y editores que leen una lista de servidores MCP." },
  { id: "terminal", label: "Terminal", blurb: "Hablá con el servidor usando curl para ver qué responde." },
  { id: "python", label: "Python", blurb: "Llamá a una herramienta desde tu propio script con HTTP simple." },
  { id: "other", label: "Cualquier cliente", blurb: "Cualquier cosa que hable MCP sobre Streamable HTTP y pueda mandar un header." },
];

export const hero = {
  line1: "Generá",
  line1Accent: "imágenes y video",
  line2a: "en",
  line2b: "tu agente con",
  line2c: brand.name,
  primary: `Sumá ${brand.name} a tu agente`,
  secondary: "¿Cómo conectarlo?",
};

export type ToolGroup = "models" | "generations" | "files" | "account";
export type Scope = "read" | "generate";

export interface ToolInfo {
  name: string;
  title: string;
  scope: Scope;
  group: ToolGroup;
  args: string;
  returns: string;
  description: string;
  /** Example arguments for the copyable tools/call body. */
  example: Record<string, unknown>;
}

/** The real tool list (`tools/list`), in the server's order. */
export const tools: ToolInfo[] = [
  {
    name: "list_models",
    title: "Listar modelos",
    scope: "read",
    group: "models",
    args: "kind?",
    returns: "{ models }",
    description: "Todos los modelos que pueden correr ahora mismo, para imágenes, video, voz o música. Tu agente elige uno de acá.",
    example: { kind: "image" },
  },
  {
    name: "get_model",
    title: "Leer un modelo",
    scope: "read",
    group: "models",
    args: "modelId",
    returns: "{ model }",
    description: "Las reglas de prompt del modelo, sus espacios de medios y sus controles, para que el agente arme un borrador que pase.",
    example: { modelId: "flux-schnell" },
  },
  {
    name: "quote",
    title: "Cotizar un borrador",
    scope: "read",
    group: "generations",
    args: "modelId, prompt?, values?, inputs?, count?",
    returns: "la cotización",
    description: "El precio exacto antes de que corra nada, y si tu saldo lo cubre. No se encola nada.",
    example: { modelId: "flux-schnell", prompt: "un faro con niebla", count: 1 },
  },
  {
    name: "generate",
    title: "Iniciar una generación",
    scope: "generate",
    group: "generations",
    args: "modelId, prompt?, values?, inputs?, count?",
    returns: "{ generations }",
    description: "Encola el trabajo por el mismo camino que el estudio. Mismos precios, mismos límites, mismos resultados.",
    example: { modelId: "flux-schnell", prompt: "un faro con niebla" },
  },
  {
    name: "get_generation",
    title: "Consultar una generación",
    scope: "read",
    group: "generations",
    args: "id",
    returns: "{ generation }",
    description: "Su estado y los archivos terminados cuando ya salió bien. El agente consulta esto después de generate.",
    example: { id: "job_..." },
  },
  {
    name: "list_generations",
    title: "Listar generaciones",
    scope: "read",
    group: "generations",
    args: "status?, kind?, limit?, before?",
    returns: "{ generations }",
    description: "Trabajo reciente del estudio, la API y los agentes por igual, primero lo más nuevo, hasta 50 por vez.",
    example: { status: "active", limit: 10 },
  },
  {
    name: "list_files",
    title: "Listar archivos",
    scope: "read",
    group: "files",
    args: "kind?, source?, limit?, before?",
    returns: "{ files }",
    description: "Tus archivos generados y subidos, para que el agente pueda reusar uno como referencia.",
    example: { kind: "image", limit: 10 },
  },
  {
    name: "get_balance",
    title: "Consultar el saldo",
    scope: "read",
    group: "account",
    args: "ninguno",
    returns: "{ balance, credits, plan }",
    description: "Los créditos que quedan y el plan, para que el agente frene antes de quedarse sin saldo.",
    example: {},
  },
];

export const toolGroups: { id: ToolGroup | "all"; label: string }[] = [
  { id: "all", label: "Todas las herramientas" },
  { id: "models", label: "Modelos" },
  { id: "generations", label: "Generaciones" },
  { id: "files", label: "Archivos" },
  { id: "account", label: "Cuenta" },
];

export const scopeFilters: { id: Scope; label: string }[] = [
  { id: "read", label: "Permiso de lectura" },
  { id: "generate", label: "Permiso de generación" },
];

export const toolsSection = {
  title: "Las herramientas que recibe tu agente",
  search: "Buscar herramientas",
  spendsBadge: "Créditos",
  copy: "Copiar llamada",
  copied: "Copiado",
  more: "Referencia",
  argsLabel: "Argumentos",
  returnsLabel: "Devuelve",
  empty: "Ninguna herramienta coincide con esa búsqueda.",
  clear: "Limpiar búsqueda",
};

export type IdeaKind = "image" | "video" | "audio" | "account";

/** Example asks to give an agent. Each card copies its prompt. */
export const ideas: { id: string; title: string; kind: IdeaKind; tools: [string, string]; prompt: string }[] = [
  {
    id: "storyboard",
    title: "Bosquejar un guion gráfico de seis cuadros",
    kind: "image",
    tools: ["list_models", "generate"],
    prompt: `Usá ${brand.name} para hacer seis cuadros en 16:9 que cuenten una historia corta sobre un farero.`,
  },
  {
    id: "price-first",
    title: "Cotizar un lote antes de mandarlo",
    kind: "image",
    tools: ["quote", "generate"],
    prompt: `Cotizá cuatro imágenes cuadradas de una taza de cerámica en ${brand.name} y después mandalas solo si cuestan menos de 5 créditos.`,
  },
  {
    id: "teaser",
    title: "Convertir una imagen fija en un clip corto",
    kind: "video",
    tools: ["list_files", "generate"],
    prompt: `Tomá mi última imagen de ${brand.name} y animala en un clip de cinco segundos con un acercamiento lento.`,
  },
  {
    id: "voice",
    title: "Ponerle voz a un recorrido de producto",
    kind: "audio",
    tools: ["get_model", "generate"],
    prompt: `Leé este guion en voz alta con un modelo de voz de ${brand.name} y dame el archivo cuando esté listo.`,
  },
  {
    id: "theme",
    title: "Componer un loop para un nivel de juego",
    kind: "audio",
    tools: ["list_models", "get_generation"],
    prompt: `Hacé un loop de música tranquila de 30 segundos para un nivel de bosque con ${brand.name} y esperá a que termine.`,
  },
  {
    id: "budget",
    title: "Informar cuánto queda para gastar",
    kind: "account",
    tools: ["get_balance", "list_generations"],
    prompt: `Decime mi saldo de ${brand.name} y listá lo que sigue en curso.`,
  },
];

export const ideaTabs: { id: IdeaKind | "all"; label: string }[] = [
  { id: "all", label: "Populares" },
  { id: "image", label: "Imagen" },
  { id: "video", label: "Video" },
  { id: "audio", label: "Audio" },
  { id: "account", label: "Cuenta" },
];

export const ideasSection = {
  title: "Cosas para pedirle a",
  titleAfter: brand.name,
  copyHint: "Copiar prompt",
  copied: "Prompt copiado",
};

export const connect = {
  title: "Conectar en dos pasos",
  step1: "Creá una clave de API",
  step1Body: "Las claves viven en la consola de desarrollador. Dale a la clave los dos permisos para que tu agente pueda iniciar trabajo y leer los resultados.",
  step1Cta: "Abrir la consola",
  step2: "Sumá el servidor a tu cliente",
  urlLabel: "Dirección del servidor",
  headerLabel: "Encabezado",
  copy: "Copiar",
  copied: "Copiado",
  copyFailed: "No se pudo copiar. Seleccioná el texto y copialo a mano.",
  keyPlaceholder: "TU_CLAVE",
  notes: [
    "Streamable HTTP con JSON-RPC 2.0. Una respuesta JSON por pedido, sin sesiones ni stream de eventos.",
    "Revisiones del protocolo 2026-07-28, 2025-11-25, 2025-06-18 y 2025-03-26.",
    "Cada clave puede hacer 120 pedidos por minuto. Cada llamada aparece en tu registro de uso.",
  ],
  dialogTitle: `Sumá ${brand.name} a tu agente`,
};

export function snippetFor(client: ClientId, url: string, key = connect.keyPlaceholder): string {
  switch (client) {
    case "config":
      return JSON.stringify(
        { mcpServers: { [brand.name.toLowerCase()]: { type: "http", url, headers: { Authorization: `Bearer ${key}` } } } },
        null,
        2,
      );
    case "terminal":
      return [
        `curl -s -X POST ${url} \\`,
        `  -H "Authorization: Bearer $PARALLAX_KEY" \\`,
        `  -H "Content-Type: application/json" \\`,
        `  -H "MCP-Protocol-Version: 2025-11-25" \\`,
        `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
      ].join("\n");
    case "python":
      return [
        "import os, requests",
        "",
        `r = requests.post("${url}",`,
        '    headers={"Authorization": f"Bearer {os.environ[\'PARALLAX_KEY\']}",',
        '             "MCP-Protocol-Version": "2025-11-25"},',
        '    json={"jsonrpc": "2.0", "id": 1, "method": "tools/call",',
        '          "params": {"name": "get_balance", "arguments": {}}})',
        'print(r.json()["result"]["structuredContent"])',
      ].join("\n");
    case "other":
      return [`URL:        ${url}`, "Transporte: Streamable HTTP (respuestas JSON)", `Header:     Authorization: Bearer ${key}`].join("\n");
  }
}

export function toolCallBody(tool: ToolInfo): string {
  return JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool.name, arguments: tool.example } }, null, 2);
}

/* ------------------------------------------------------------------ developer console */

export const dev = {
  title: "Consola de desarrollador",
  intro: `Claves, uso y webhooks para la API de ${brand.name} y el servidor MCP.`,
  tabs: [
    { id: "keys", label: "Claves de API" },
    { id: "usage", label: "Uso" },
    { id: "webhooks", label: "Webhooks" },
    { id: "reference", label: "Referencia" },
  ] as const,
  signedOut: {
    title: `Construí con ${brand.name}`,
    body: "Creá claves de API, seguí cada llamada que hacen tu código y tus agentes, y recibí un webhook cuando termina una generación. Entrá con una cuenta gratis para empezar.",
    cta: "Crear cuenta",
    login: "Entrar",
    guest: "Estás usando una cuenta de invitado. Creá una cuenta gratis para hacer claves de API y webhooks.",
    points: [
      "API REST para modelos, precios, generaciones y archivos",
      "Servidor MCP para agentes de IA, con las mismas claves",
      "Webhooks firmados con reintentos y registro de entregas",
    ],
  },
  keys: {
    title: "Claves de API",
    blurb: "Una clave sirve tanto para la API REST como para el servidor MCP. Mantenela en secreto.",
    create: "Crear clave",
    name: "Nombre",
    namePlaceholder: "Clave sin nombre",
    scopes: "Permisos",
    scopeHelp: { read: "Leer modelos, precios, generaciones, archivos y saldo.", generate: "Iniciar y cancelar generaciones y subir archivos." },
    expiry: "Vencimiento",
    empty: "Todavía no hay claves. Creá una para llamar a la API o conectar un agente.",
    secretTitle: "Copiá tu clave nueva ahora",
    secretWarn: "Esta es la única vez que se muestra la clave. Solo guardamos una huella, así que no se puede volver a mostrar. Si la perdés, revocala y creá una nueva.",
    done: "Ya la guardé",
    rename: "Renombrar",
    revoke: "Revocar",
    revokeTitle: "¿Revocar esta clave?",
    revokeBody: "Todo lo que la use deja de funcionar al instante. Esto no se puede deshacer.",
    revoked: "Revocada",
    neverUsed: "Nunca usada",
    lastUsed: "Último uso",
    created: "Creada",
    save: "Guardar",
    cancel: "Cancelar",
    of: (n: number, limit: number) => `${n} de ${limit} activas`,
  },
  usage: {
    title: "Uso",
    blurb: "Cada llamada hecha con tus claves en los últimos 30 días, primero la más nueva.",
    allKeys: "Todas las claves",
    keyFilter: "Clave",
    last24: "Últimas 24 horas",
    requests: "Pedidos",
    errors: "Errores",
    credits: "Créditos retenidos",
    empty: "Todavía no hay llamadas. Las llamadas hechas con tus claves aparecen acá.",
    more: "Ver más",
    cols: ["Hora", "Clave", "Método", "Ruta", "Estado", "Créditos"],
  },
  hooks: {
    title: "Webhooks",
    blurb: "Hacemos POST de JSON firmado a tu endpoint cuando una generación termina, falla o se cancela.",
    create: "Agregar endpoint",
    url: "URL del endpoint",
    urlPlaceholder: "https://example.com/parallax-hook",
    description: "Descripción",
    events: "Eventos",
    enabled: "Habilitado",
    empty: "Todavía no hay endpoints. Agregá uno para enterarte de las generaciones terminadas sin hacer polling.",
    secretTitle: "Copiá el secreto de firma ahora",
    secretWarn: "Esta es la única vez que se muestra el secreto. Usalo para verificar el header Parallax-Webhook-Signature.",
    edit: "Editar",
    delete: "Eliminar",
    deleteTitle: "¿Eliminar este endpoint?",
    deleteBody: "Su registro de entregas se borra junto con él.",
    rotate: "Rotar secreto",
    rotateBody: "El secreto viejo deja de funcionar al instante.",
    test: "Enviar prueba",
    deliveries: "Entregas",
    noDeliveries: "Todavía no hay entregas. Mandá un evento de prueba para probar el endpoint.",
    retry: "Reintentar",
    more: "Ver más",
  },
  reference: {
    title: "Referencia REST",
    blurb: "Todas las rutas públicas, leídas del documento OpenAPI en vivo. Mandá tu clave como bearer token.",
    openapi: "OpenAPI JSON",
    scope: "Permiso",
    params: "Parámetros",
    body: "Cuerpo",
    example: "Ejemplo",
  },
  retry: "Reintentar",
};
