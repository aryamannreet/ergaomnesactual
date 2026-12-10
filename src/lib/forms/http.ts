import { NextResponse } from "next/server";
import { checkRateLimit, type LimitName } from "../security/ratelimit";
import { TURNSTILE_FIELD, verifyTurnstile } from "../security/turnstile";
import type { ErrorCode } from "./schemas";

/** Shared helpers for the form route handlers. Never logs bodies, headers, IPs or user agents. */
export const MAX_BODY_BYTES = 20_000;

export type ApiError = { ok: false; code: "invalid" | "unavailable" | "rejected" | "topicTaken" | "notFound" | "locked" | "rateLimited" | "challenge"; errors?: Record<string, ErrorCode> };
export type ApiOk = { ok: true; [k: string]: unknown };

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
export const json = (body: ApiOk | ApiError, status = 200, extra: Record<string, string> = {}) => NextResponse.json(body, { status, headers: { ...headers, ...extra } });

export function sameOrigin(request: Request, siteUrl: string): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const o = new URL(origin).host;
    const allowed = new Set([new URL(siteUrl).host, new URL(request.url).host]);
    const host = request.headers.get("host");
    if (host) allowed.add(host);
    return allowed.has(o);
  } catch {
    return false;
  }
}

/** Read a small JSON object body. Returns null when the type, size or syntax is wrong. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return null;
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export type GateOptions = {
  /** Which rate-limit bucket this route belongs to. */
  bucket: LimitName;
  /** Require a Turnstile token (pitch, contact, newsletter). */
  challenge: boolean;
  /** What a bot that filled the honeypot sees. Must look like success. */
  fake?: () => ApiOk;
};

/**
 * Common gate for every public form post. Order matters:
 *   1. same-origin (cheap, no I/O)
 *   2. rate limit (before reading the body, so floods cost us almost nothing)
 *   3. JSON body, size and type
 *   4. honeypot: reject the request or return the endpoint's decoy response
 *   5. Turnstile challenge
 * Nothing here logs addresses, headers or bodies.
 */
export async function gate(
  request: Request,
  siteUrl: string,
  opts: GateOptions,
): Promise<{ body: Record<string, unknown> } | { response: ReturnType<typeof json> }> {
  if (!sameOrigin(request, siteUrl)) return { response: json({ ok: false, code: "rejected" }, 403) };

  const rl = await checkRateLimit(opts.bucket, request.headers);
  if (!rl.ok) {
    if (rl.reason === "limited") return { response: json({ ok: false, code: "rateLimited" }, 429, { "Retry-After": String(rl.retryAfter) }) };
    logEvent("ratelimit.unavailable");
    return { response: json({ ok: false, code: "unavailable" }, 503) };
  }

  const body = await readJson(request);
  if (!body) return { response: json({ ok: false, code: "rejected" }, 400) };

  if (typeof body.website_url === "string" && body.website_url !== "") {
    return { response: opts.fake ? json(opts.fake()) : json({ ok: false, code: "rejected" }, 403) };
  }

  if (opts.challenge) {
    const c = await verifyTurnstile(body[TURNSTILE_FIELD], { expectedHost: new URL(siteUrl).host });
    if (c === "unavailable") {
      logEvent("challenge.unavailable");
      return { response: json({ ok: false, code: "unavailable" }, 503) };
    }
    if (c === "failed") return { response: json({ ok: false, code: "challenge" }, 403) };
  }
  return { body };
}

/** Log a fixed event name only. Never pass error messages: SDK errors can echo request bodies. */
export const logEvent = (event: string) => console.error(`[form] ${event}`);
