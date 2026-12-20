"use client";

import { useState, useSyncExternalStore } from "react";
import { signInRequests, subscribeSignIn } from "@/lib/session";
import { LoginDialog } from "./login-dialog";

/** Opens the sign-in window whenever any screen calls `requestSignIn()` (for example `ensureSession`). */
export function GlobalSignIn() {
  const count = useSyncExternalStore(subscribeSignIn, signInRequests, () => 0);
  // Open while there is a request newer than the last time the window was closed.
  const [closedAt, setClosedAt] = useState(0);
  return <LoginDialog open={count > closedAt} onOpenChange={(o) => !o && setClosedAt(count)} mode="login" />;
}
