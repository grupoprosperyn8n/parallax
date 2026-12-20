import "server-only";

import type { NextRequest } from "next/server";
import { SESSION_COOKIE, publicUser, userById, type User } from "@/server/auth";
import { balance } from "@/server/credits";
import { getPreferences } from "./prefs";

/** The session token from the request, used to tell "this device" apart from the others. */
export function currentToken(req: NextRequest): string | undefined {
  return req.cookies.get(SESSION_COOKIE)?.value;
}

/** Everything a settings screen needs in one read. */
export function accountOverview(user: User) {
  const fresh = userById(user.id) ?? user;
  return {
    user: publicUser(fresh),
    balance: balance(fresh.id),
    preferences: getPreferences(fresh.id),
    hasPassword: !fresh.isGuest,
  };
}
