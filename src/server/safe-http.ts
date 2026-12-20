import "server-only";

import http from "node:http";
import https from "node:https";
import net from "node:net";
import { guardedLookup, isPrivateAddress } from "./developer/netguard";

/**
 * One HTTP request to an address we do not control (a provider's result file or upload host).
 * The socket's own DNS lookup refuses any private answer, so the address that was checked is the
 * address that is connected to: a host that changes its answer between check and connect cannot
 * reach our network. Redirects are never followed here; the caller decides, and calls again.
 * `loopback` (tests only) skips the address check.
 */
export interface SafeAnswer {
  status: number;
  location: string | null;
  body: Buffer;
}

export class SafeRequestError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

export function safeRequest(
  url: URL,
  opts: { method?: "GET" | "PUT" | "POST"; headers?: Record<string, string>; body?: Buffer; maxBytes: number; timeoutMs: number; loopback?: boolean },
): Promise<SafeAnswer> {
  return new Promise((resolve, reject) => {
    const secure = url.protocol === "https:";
    if (!secure && !opts.loopback && url.protocol !== "http:") return reject(new SafeRequestError("refused address"));
    // Node never calls `lookup` for an address written as numbers, so those are checked here.
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!opts.loopback && net.isIP(host) && isPrivateAddress(host)) return reject(new SafeRequestError("refused address"));
    const lib = secure ? https : http;
    const headers = { ...(opts.headers ?? {}) };
    if (opts.body) headers["Content-Length"] = String(opts.body.length);
    const req = lib.request(
      url,
      { method: opts.method ?? "GET", headers, lookup: guardedLookup(Boolean(opts.loopback)), timeout: opts.timeoutMs, agent: false },
      (res) => {
        const chunks: Buffer[] = [];
        let total = 0;
        const declared = Number(res.headers["content-length"]);
        if (Number.isFinite(declared) && declared > opts.maxBytes) {
          req.destroy();
          return reject(new SafeRequestError("El resultado es demasiado grande."));
        }
        res.on("data", (c: Buffer) => {
          total += c.length;
          if (total > opts.maxBytes) {
            req.destroy();
            return reject(new SafeRequestError("El resultado es demasiado grande."));
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status: res.statusCode ?? 0, location: typeof res.headers.location === "string" ? res.headers.location : null, body: Buffer.concat(chunks) }));
        res.on("error", () => reject(new SafeRequestError("network error")));
      },
    );
    req.on("timeout", () => req.destroy(new SafeRequestError("timed out")));
    req.on("error", (err) => reject(err instanceof SafeRequestError ? err : new SafeRequestError("network error")));
    if (opts.body) req.write(opts.body);
    req.end();
  });
}
