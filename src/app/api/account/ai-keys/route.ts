import { PROVIDERS, keyStatus } from "@/server/providers/keys";
import { route } from "@/server/http";

/** GET /api/account/ai-keys  { providers: { google: { connected, last4, limits, usage }, wavespeed: {...} } }. No key ever comes back. */
export const GET = route(({ user }) => ({ providers: Object.fromEntries(PROVIDERS.map((p) => [p, keyStatus(user.id, p)])) }));
