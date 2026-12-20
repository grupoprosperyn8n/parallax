import "server-only";

/**
 * Keys that must never reach a log, an error or a response. Patterns catch the usual shapes;
 * `remember` adds each member key the process handles, whatever its prefix. Entries are only ever
 * pushed out one at a time when the list is full, never cleared together, so a key stays masked
 * for as long as the process runs. `scrub(text, [key])` also masks the exact key in use for a call.
 */
const known = ((globalThis as unknown as { __parallaxKnownSecrets?: Set<string> }).__parallaxKnownSecrets ??= new Set());
const LIMIT = 20_000;

export function remember(secret: string) {
  if (secret.length < 8) return;
  known.delete(secret); // re-adding moves it to the newest place
  known.add(secret);
  if (known.size > LIMIT) known.delete(known.values().next().value as string);
}

export function scrub(text: string, keys: string[] = []): string {
  let out = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[key]")
    .replace(/pxk_[A-Za-z0-9_-]{16,}/g, "[api-key]")
    .replace(/(x-goog-api-key["'\s:=]+)[^\s"',}]+/gi, "$1[key]")
    .replace(/(authorization["'\s:=]+bearer\s+)[^\s"',}]+/gi, "$1[key]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[key]");
  for (const secret of [...keys, ...known]) if (secret.length >= 8 && out.includes(secret)) out = out.split(secret).join("[key]");
  return out;
}
