import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sanity webhook signature check. Sanity signs `${timestamp}.${rawBody}` with HMAC-SHA256 using the webhook
 * secret and sends `sanity-webhook-signature: t=<ms>,v1=<base64url>`. We recompute and compare in constant time,
 * and reject stale timestamps. The raw body must be the exact bytes received (read it with request.text()).
 * VERIFY against a real Sanity webhook delivery before launch (SECURITY.md).
 */
export const SIGNATURE_HEADER = "sanity-webhook-signature";
export const MAX_AGE_MS = 5 * 60 * 1000;

export type SignatureResult = "ok" | "missing" | "malformed" | "stale" | "mismatch";

export function sign(rawBody: string, secret: string, timestamp: number): string {
  const mac = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("base64url");
  return `t=${timestamp},v1=${mac}`;
}

export function verifySignature(rawBody: string, header: string | null, secret: string | undefined, now = Date.now()): SignatureResult {
  if (!secret) return "missing";
  if (!header) return "missing";
  const parts = Object.fromEntries(header.split(",").map((p) => { const i = p.indexOf("="); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isFinite(t) || !v1 || !/^[A-Za-z0-9_-]+$/.test(v1)) return "malformed";
  if (Math.abs(now - t) > MAX_AGE_MS) return "stale";
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("base64url"));
  const given = Buffer.from(v1);
  return given.length === expected.length && timingSafeEqual(given, expected) ? "ok" : "mismatch";
}
