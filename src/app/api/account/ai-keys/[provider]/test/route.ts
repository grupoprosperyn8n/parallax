import { testProviderKey } from "@/server/providers/test";
import { isProvider, keyOf } from "@/server/providers/keys";
import { notFound, rateLimit, route } from "@/server/http";

/**
 * POST /api/account/ai-keys/<provider>/test  { ok, message }
 * A free, read-only call. It shows the key is accepted; it cannot show that a generation will be paid.
 */
export const POST = route<{ provider: string }>(async ({ user, params }) => {
  if (!isProvider(params.provider)) throw notFound("Proveedor desconocido.");
  rateLimit(`ai-key-test:${user.id}`, 10, 3_600_000);
  const held = keyOf(user.id, params.provider);
  if (held.state === "none") return { ok: false, message: "Todavía no guardaste una clave." };
  if (held.state === "unreadable") return { ok: false, message: "No pudimos abrir la clave guardada. Volvé a pegarla y guardala." };
  return testProviderKey(params.provider, held.key);
});
