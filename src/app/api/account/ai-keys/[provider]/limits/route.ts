import { isProvider, keyStatus, setLimits } from "@/server/providers/keys";
import { notFound, rateLimit, readJson, route } from "@/server/http";

/**
 * PATCH /api/account/ai-keys/<provider>/limits  { images, videos }   0 to 500 each.
 * Browser session only: this is a settings route, and a developer API key (pxk_) never reaches it.
 */
export const PATCH = route<{ provider: string }>(async ({ req, user, params }) => {
  if (!isProvider(params.provider)) throw notFound("Proveedor desconocido.");
  rateLimit(`ai-key-limits:${user.id}`, 30, 3_600_000);
  const body = await readJson(req, 1_000);
  setLimits(user.id, params.provider, { images: body.images, videos: body.videos });
  return keyStatus(user.id, params.provider);
});
