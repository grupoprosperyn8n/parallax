import "server-only";

import fs from "node:fs";
import path from "node:path";
import { HARNESS_MARKER, testOverrideAllowed } from "@/lib/test-gate";
import { dataDir } from "./db";

/** The raw override address from `envName`, or null when this process may not use one. */
export function testBase(envName: string): string | null {
  const raw = (process.env[envName] ?? "").trim();
  if (!raw) return null;
  const allowed = testOverrideAllowed({
    allowFlag: process.env.PARALLAX_ALLOW_TEST_GOOGLE,
    nodeEnv: process.env.NODE_ENV,
    markerPresent: fs.existsSync(path.join(dataDir(), HARNESS_MARKER)),
  });
  return allowed ? raw : null;
}
