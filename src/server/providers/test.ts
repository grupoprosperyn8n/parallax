import "server-only";

import { testGoogleKey } from "../google/api";
import type { Provider } from "./keys";

/** The free «Probar» call of each provider. */
export async function testProviderKey(provider: Provider, key: string): Promise<{ ok: boolean; message: string }> {
  if (provider === "google") return testGoogleKey(key);
  return { ok: false, message: "Este proveedor todavía no se puede probar." };
}
