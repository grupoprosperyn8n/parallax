import { publicUser, userById } from "@/server/auth";
import { balance } from "@/server/credits";
import { publicRoute } from "@/server/http";

/**
 * Who is signed in. `user` is null when signed out. `balance` stays in the answer for old
 * clients; nothing on screen shows it.
 */
export const GET = publicRoute(({ user }) => {
  if (!user) return { user: null, balance: 0 };
  return { user: publicUser(userById(user.id) ?? user), balance: balance(user.id) };
});
