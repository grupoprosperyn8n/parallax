import { badRequest, readJson, route } from "@/server/http";
import { markRead, unreadCount } from "@/server/notify";

/** POST /api/notifications/read  { all: true } or { ids: string[] } */
export const POST = route(async ({ req, user }) => {
  const body = await readJson(req);
  let changed: number;
  if (body.all === true) changed = markRead(user.id, "all");
  else if (Array.isArray(body.ids) && body.ids.length <= 200 && body.ids.every((x) => typeof x === "string" && x.length <= 64)) {
    changed = markRead(user.id, body.ids as string[]);
  } else throw badRequest('Mandá { "all": true } o una lista de hasta 200 ids de notificaciones.');
  return { changed, unread: unreadCount(user.id) };
});
