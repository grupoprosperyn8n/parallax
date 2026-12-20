import { PROVIDERS, isProvider, keyStatus, removeKey, saveKey } from "@/server/providers/keys";
import { badRequest, notFound, rateLimit, readJson, route } from "@/server/http";

function provider(params: { provider: string }) {
  if (!isProvider(params.provider)) throw notFound(`Proveedores: ${PROVIDERS.join(", ")}.`);
  return params.provider;
}

/** GET /api/account/ai-keys/<provider>  { connected, last4 }. The key itself never comes back. */
export const GET = route<{ provider: string }>(({ user, params }) => keyStatus(user.id, provider(params)));

/** PUT /api/account/ai-keys/<provider>  { key }   Saves the member's own key for that provider, encrypted. */
export const PUT = route<{ provider: string }>(async ({ req, user, params }) => {
  const p = provider(params);
  rateLimit(`ai-key-save:${user.id}`, 20, 3_600_000);
  const body = await readJson(req, 4_000);
  if (typeof body.key !== "string") throw badRequest("Mandá la clave en el campo key.");
  saveKey(user.id, p, body.key);
  return keyStatus(user.id, p);
});

/** DELETE /api/account/ai-keys/<provider>  Forgets the key. */
export const DELETE = route<{ provider: string }>(({ user, params }) => {
  const p = provider(params);
  removeKey(user.id, p);
  return keyStatus(user.id, p);
});
