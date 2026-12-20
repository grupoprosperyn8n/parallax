import { get } from "./db";
import { ApiError } from "./http";

/**
 * Who may open an account. Off by default: this site is for its owner and their shop, so there
 * is no sign-up and no guest. `PARALLAX_OPEN_SIGNUP=1` opens both. A fresh install, with no
 * account that has a password yet, can always create its first owner.
 */
export function openSignup(): boolean {
  return /^(1|true|on|yes)$/i.test((process.env.PARALLAX_OPEN_SIGNUP ?? "").trim());
}

/** True while the database holds no account with a password (demo-seed members and guests have none). */
export function needsFirstOwner(): boolean {
  return !get("SELECT 1 FROM users WHERE password_hash IS NOT NULL LIMIT 1");
}

/**
 * While sign-up is closed the last account with a password stays: without it the site would look
 * like a fresh install, and the next visitor could become its owner.
 */
export function requireNotLastAccount(userId: string): void {
  if (openSignup()) return;
  const mine = get("SELECT 1 FROM users WHERE id = ? AND password_hash IS NOT NULL", userId);
  const other = get("SELECT 1 FROM users WHERE id != ? AND password_hash IS NOT NULL LIMIT 1", userId);
  if (mine && !other) throw new ApiError(409, "last_account", "Es la única cuenta de este sitio, así que no se puede eliminar.");
}

/** What the sign-up button and the join form look at. */
export function signupAvailable(): boolean {
  return openSignup() || needsFirstOwner();
}

export const SIGNUP_CLOSED = "Las cuentas nuevas están cerradas. Iniciá sesión con tu cuenta.";

export function signupClosed(): ApiError {
  return new ApiError(403, "signup_closed", SIGNUP_CLOSED);
}

/** A guest is a leftover of an open site; while it is closed they can look but not use paid or provider work. */
export function requireMember(user: { isGuest: boolean }): void {
  if (user.isGuest && !openSignup()) throw new ApiError(403, "account_required", "Iniciá sesión con tu cuenta para generar.");
}
