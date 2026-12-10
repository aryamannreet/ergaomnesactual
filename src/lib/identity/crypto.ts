import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
export { sealEncryptedValue as encrypt, openEncryptedValue as decrypt } from "../security/envelope";

/** Application-layer encryption for vault fields (AES-256-GCM). Key: 32 random bytes, base64, from the environment. */
export function parseKey(b64: string | undefined): Buffer {
  const key = Buffer.from(b64 ?? "", "base64");
  if (key.length !== 32) throw new Error("VAULT_ENCRYPTION_KEY must be 32 bytes, base64 encoded");
  return key;
}

/** 256-bit random token for the private status link. Only its hash is stored. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Opaque pitch id, safe to store in the CMS. Crockford-style base32, 12 chars. */
export function newPitchId(): string {
  const alphabet = "abcdefghjkmnpqrstvwxyz23456789";
  return Array.from(randomBytes(12), (b) => alphabet[b % alphabet.length]).join("");
}
