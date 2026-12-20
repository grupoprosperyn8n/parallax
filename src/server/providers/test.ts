import "server-only";

import { testGoogleKey } from "../google/api";
import { testWaveSpeedKey } from "../wavespeed/api";
import type { Provider } from "./keys";

/** The free «Probar» call of each provider. */
export function testProviderKey(provider: Provider, key: string): Promise<{ ok: boolean; message: string }> {
  return provider === "google" ? testGoogleKey(key) : testWaveSpeedKey(key);
}
