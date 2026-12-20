import { publicRoute } from "@/server/http";
import { formatCatalog } from "@/server/ads/catalog";
import { copyWriter } from "@/server/ads/copy";

/** GET /api/ads/formats — the ad format catalog. Works signed out. */
export const GET = publicRoute(({ user }) => ({ formats: formatCatalog(user?.id), copyWriter: copyWriter().kind }));
