import "server-only";

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dataDir } from "./db";

/**
 * Encryption for secrets that belong to a member (their keys for AI providers).
 *
 * AES-256-GCM, with the member id and the provider as additional authenticated data, so a stored value
 * cannot be copied onto another member's row, or another provider's, and still open.
 *
 * The master secret is, in order:
 *   1. PARALLAX_SECRETS_KEY, when set (at least 32 characters; any text, stretched with HKDF)
 *   2. 32 random bytes in `<data dir>/secrets.key`, created once with mode 0600
 *
 * Keep the data directory backed up together with the database: without the master secret,
 * saved keys cannot be opened and members paste them again.
 */

const FILE = "secrets.key";
const holder = globalThis as typeof globalThis & { __parallaxMaster?: Buffer };

function fromEnv(): Buffer | null {
  const raw = (process.env.PARALLAX_SECRETS_KEY ?? "").trim();
  if (!raw) return null;
  if (raw.length < 32) throw new Error("PARALLAX_SECRETS_KEY needs at least 32 characters.");
  return Buffer.from(hkdfSync("sha256", raw, "parallax-secrets-v1", "master", 32));
}

const filePath = () => path.join(dataDir(), FILE);

function readFile(): Buffer {
  const bytes = fs.readFileSync(filePath());
  if (bytes.length !== 32) throw new Error(`${FILE} is damaged (expected 32 bytes).`);
  return bytes;
}

/** Creates the file without ever letting a reader see it half written, and without a race between processes. */
function createFile(): Buffer {
  const file = filePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmp, randomBytes(32), { mode: 0o600, flag: "wx" });
  try {
    fs.linkSync(tmp, file); // atomic, and fails if another process got there first
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EEXIST") {
      try {
        fs.writeFileSync(file, fs.readFileSync(tmp), { mode: 0o600, flag: "wx" }); // no hard links on this volume
      } catch (inner) {
        if ((inner as NodeJS.ErrnoException).code !== "EEXIST") throw inner;
      }
    }
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  return readFile();
}

/**
 * Reading never creates the file: if it is missing or damaged while saved keys exist, those keys
 * cannot be opened and the members paste them again. Only saving a new key (`create`) starts a
 * fresh file, and a damaged one is moved aside first, never overwritten.
 */
function master(create: boolean): Buffer {
  if (holder.__parallaxMaster) return holder.__parallaxMaster;
  const fromEnvironment = fromEnv();
  if (fromEnvironment) return (holder.__parallaxMaster = fromEnvironment);
  const file = filePath();
  if (fs.existsSync(file)) {
    try {
      return (holder.__parallaxMaster = readFile());
    } catch (err) {
      if (!create) throw err;
      fs.renameSync(file, `${file}.damaged-${Date.now()}`);
    }
  } else if (!create) {
    throw new Error(`${FILE} is missing`);
  }
  return (holder.__parallaxMaster = createFile());
}

const aad = (userId: string, scope: string) => Buffer.from(`parallax:secret:v1:${scope}:${userId}`);

export function seal(userId: string, scope: string, plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", master(true), iv);
  cipher.setAAD(aad(userId, scope));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return "v1." + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Throws when the value was tampered with, belongs to another member, or the master secret changed. */
export function open(userId: string, scope: string, sealed: string): string {
  if (!sealed.startsWith("v1.")) throw new Error("unknown secret format");
  const raw = Buffer.from(sealed.slice(3), "base64url");
  if (raw.length < 29) throw new Error("secret too short");
  const decipher = createDecipheriv("aes-256-gcm", master(false), raw.subarray(0, 12));
  decipher.setAAD(aad(userId, scope));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}
