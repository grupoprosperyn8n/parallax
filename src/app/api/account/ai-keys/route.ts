import { allKeyStatus } from "@/server/providers/keys";
import { route } from "@/server/http";

/** GET /api/account/ai-keys  { providers: { google: { connected, last4 }, wavespeed: {...} } }. No key ever comes back. */
export const GET = route(({ user }) => ({ providers: allKeyStatus(user.id) }));
