import { createHmac } from "node:crypto";

/**
 * Rate limiting for forms and APIs.
 *
 * Privacy rules (CLAUDE.md, Anonymity): the visitor's address is turned into a salted hash in memory,
 * the hash rotates every UTC day, nothing is logged, and counters expire with their window. The raw address
 * is never stored, logged or sent anywhere. Counters live in Upstash Redis through its REST API (no SDK).
 *
 * In production with no Upstash configuration the limiter FAILS CLOSED (the form reports "unavailable")
 * rather than letting unlimited submissions through. Outside production it uses process memory.
 */
export type LimitName = "pitch" | "contact" | "newsletter" | "credit" | "status" | "sanitize" | "identity";
export type Limit = { max: number; windowSec: number };

export const LIMITS: Record<LimitName, Limit> = {
  pitch: { max: 4, windowSec: 3600 },
  contact: { max: 5, windowSec: 3600 },
  newsletter: { max: 5, windowSec: 3600 },
  credit: { max: 10, windowSec: 3600 },
  status: { max: 40, windowSec: 3600 },
  sanitize: { max: 20, windowSec: 3600 },
  identity: { max: 60, windowSec: 3600 },
};

export interface Counter {
  /** Increment and return the new count. The key expires after ttlSec. */
  incr(key: string, ttlSec: number): Promise<number>;
}

type Fetch = typeof fetch;

export class UpstashCounter implements Counter {
  constructor(private url: string, private token: string, private fetchImpl: Fetch = fetch) {}
  async incr(key: string, ttlSec: number): Promise<number> {
    const res = await this.fetchImpl(`${this.url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, String(ttlSec)]]),
      cache: "no-store",
    });
    if (!res.ok) throw new Error("ratelimit backend error");
    const out = (await res.json()) as { result?: unknown }[];
    const n = Number(out?.[0]?.result);
    if (!Number.isFinite(n)) throw new Error("ratelimit backend error");
    return n;
  }
}

export class MemoryCounter implements Counter {
  private m = new Map<string, { n: number; until: number }>();
  async incr(key: string, ttlSec: number): Promise<number> {
    const now = Date.now();
    for (const [k, v] of this.m) if (v.until <= now) this.m.delete(k);
    const cur = this.m.get(key);
    if (cur) { cur.n += 1; return cur.n; }
    this.m.set(key, { n: 1, until: now + ttlSec * 1000 });
    return 1;
  }
}

const g = globalThis as unknown as { __eoMemoryCounter?: MemoryCounter };

export function counterFor(env: NodeJS.ProcessEnv = process.env, fetchImpl?: Fetch): Counter | null {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) return new UpstashCounter(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN, fetchImpl);
  if (env.NODE_ENV === "production") return null;
  return (g.__eoMemoryCounter ??= new MemoryCounter());
}

/** First hop the platform put in front of us. On Vercel these headers are set by the platform, not the client. */
export function clientAddress(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || "unknown";
}

/** Salted, day-rotating hash of the address. Not reversible without the salt; not linkable across days. */
export function addressKey(address: string, env: NodeJS.ProcessEnv = process.env, now = Date.now()): string {
  const day = new Date(now).toISOString().slice(0, 10);
  const salt = env.RATE_LIMIT_SALT || (env.NODE_ENV === "production" ? "" : "dev-only-salt");
  return createHmac("sha256", `${salt}:${day}`).update(address).digest("hex").slice(0, 32);
}

export type LimitResult = { ok: true } | { ok: false; reason: "limited"; retryAfter: number } | { ok: false; reason: "unavailable" };

export async function checkRateLimit(
  name: LimitName,
  headers: Headers,
  opts: { env?: NodeJS.ProcessEnv; counter?: Counter | null; now?: number } = {},
): Promise<LimitResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const counter = opts.counter === undefined ? counterFor(env) : opts.counter;
  // Production needs a salt as well as a counter; otherwise the keys would be guessable hashes of addresses.
  if (!counter || (env.NODE_ENV === "production" && !env.RATE_LIMIT_SALT)) return { ok: false, reason: "unavailable" };
  const { max, windowSec } = LIMITS[name];
  const windowIdx = Math.floor(now / 1000 / windowSec);
  const key = `eo:rl:${name}:${windowIdx}:${addressKey(clientAddress(headers), env, now)}`;
  try {
    const n = await counter.incr(key, windowSec + 5);
    if (n > max) return { ok: false, reason: "limited", retryAfter: Math.max(1, (windowIdx + 1) * windowSec - Math.floor(now / 1000)) };
    return { ok: true };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
