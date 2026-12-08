import { describe, expect, it } from "vitest";
import { LIMITS, MemoryCounter, UpstashCounter, addressKey, checkRateLimit, clientAddress, counterFor } from "../../src/lib/security/ratelimit";

const env = (o: Record<string, string> = {}) => ({ NODE_ENV: "test", ...o }) as unknown as NodeJS.ProcessEnv;
const h = (ip: string) => new Headers({ "x-real-ip": ip });

describe("rate limit", () => {
  it("allows up to the limit then blocks with a retry time", async () => {
    const counter = new MemoryCounter();
    const now = 1_700_000_000_000;
    for (let i = 0; i < LIMITS.pitch.max; i++) expect((await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter, now })).ok).toBe(true);
    const blocked = await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter, now });
    expect(blocked).toMatchObject({ ok: false, reason: "limited" });
    if (!blocked.ok && blocked.reason === "limited") expect(blocked.retryAfter).toBeGreaterThan(0);
  });
  it("counts addresses and buckets separately", async () => {
    const counter = new MemoryCounter();
    for (let i = 0; i < LIMITS.pitch.max + 1; i++) await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter });
    expect((await checkRateLimit("pitch", h("2.2.2.2"), { env: env(), counter })).ok).toBe(true);
    expect((await checkRateLimit("contact", h("1.1.1.1"), { env: env(), counter })).ok).toBe(true);
  });
  it("opens a fresh window after the old one", async () => {
    const counter = new MemoryCounter();
    const t = 1_700_000_000_000;
    for (let i = 0; i < LIMITS.pitch.max + 1; i++) await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter, now: t });
    expect((await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter, now: t + 3600_000 })).ok).toBe(true);
  });
  it("keys are salted hashes that rotate daily and never contain the address", () => {
    const e = env({ RATE_LIMIT_SALT: "s1" });
    const a = addressKey("203.0.113.9", e, Date.UTC(2026, 0, 1));
    expect(a).not.toContain("203");
    expect(a).toHaveLength(32);
    expect(addressKey("203.0.113.9", e, Date.UTC(2026, 0, 2))).not.toBe(a);
    expect(addressKey("203.0.113.9", env({ RATE_LIMIT_SALT: "s2" }), Date.UTC(2026, 0, 1))).not.toBe(a);
  });
  it("the stored key never contains the raw address", async () => {
    const keys: string[] = [];
    await checkRateLimit("contact", h("198.51.100.77"), { env: env(), counter: { incr: async (k) => { keys.push(k); return 1; } } });
    expect(keys.join()).not.toContain("198.51.100.77");
  });
  it("reads the platform address header, first hop only", () => {
    expect(clientAddress(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" }))).toBe("9.9.9.9");
    expect(clientAddress(new Headers())).toBe("unknown");
  });
  it("FAILS CLOSED in production without Upstash or without a salt", async () => {
    const prod = env({ NODE_ENV: "production" });
    expect(counterFor(prod)).toBeNull();
    expect(await checkRateLimit("pitch", h("1.1.1.1"), { env: prod })).toEqual({ ok: false, reason: "unavailable" });
    const noSalt = env({ NODE_ENV: "production", UPSTASH_REDIS_REST_URL: "https://x", UPSTASH_REDIS_REST_TOKEN: "t" });
    expect(await checkRateLimit("pitch", h("1.1.1.1"), { env: noSalt, counter: new MemoryCounter() })).toEqual({ ok: false, reason: "unavailable" });
  });
  it("fails closed when the backend errors", async () => {
    const r = await checkRateLimit("pitch", h("1.1.1.1"), { env: env(), counter: { incr: async () => { throw new Error("down"); } } });
    expect(r).toEqual({ ok: false, reason: "unavailable" });
  });
  it("Upstash counter sends INCR+EXPIRE in one pipeline with the bearer token", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const fetchImpl = (async (url: string, init: RequestInit) => { seen = { url, init }; return new Response(JSON.stringify([{ result: 3 }, { result: 1 }])); }) as unknown as typeof fetch;
    const n = await new UpstashCounter("https://r.example.io/", "tok", fetchImpl).incr("k", 60);
    expect(n).toBe(3);
    expect(seen!.url).toBe("https://r.example.io/pipeline");
    expect((seen!.init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(JSON.parse(String(seen!.init.body))).toEqual([["INCR", "k"], ["EXPIRE", "k", "60"]]);
  });
});
