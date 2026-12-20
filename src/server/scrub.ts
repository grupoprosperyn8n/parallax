import "server-only";

/**
 * Keys that must never reach a log, an error or a response. Patterns catch the usual shapes;
 * `remember` adds each member key the process handles, whatever its prefix.
 */
const known = ((globalThis as unknown as { __parallaxKnownSecrets?: Set<string> }).__parallaxKnownSecrets ??= new Set());

export function remember(secret: string) {
  if (secret.length >= 8) {
    if (known.size > 2000) known.clear();
    known.add(secret);
  }
}

export function scrub(text: string): string {
  let out = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[key]")
    .replace(/pxk_[A-Za-z0-9_-]{16,}/g, "[api-key]")
    .replace(/(x-goog-api-key["'\s:=]+)[^\s"',}]+/gi, "$1[key]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[key]");
  for (const secret of known) if (out.includes(secret)) out = out.split(secret).join("[key]");
  return out;
}
