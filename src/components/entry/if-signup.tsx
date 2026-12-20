"use client";

import type { ReactNode } from "react";
import { useSession } from "@/lib/session";

/**
 * Shows its children only while the site takes new accounts. This site is private unless the
 * server says otherwise, so a "Create account" button or a guest note is hidden until the
 * first session answer says it is open, and never flashes in on a closed site.
 */
export function IfSignup({ children }: { children: ReactNode }) {
  const { signupOpen } = useSession();
  return signupOpen ? <>{children}</> : null;
}

/** A "create account" label. On a closed site the same button reads "Iniciar sesión" and opens sign-in. */
export function JoinText({ children }: { children: ReactNode }) {
  const { signupOpen } = useSession();
  return <>{signupOpen ? children : "Iniciar sesión"}</>;
}
