import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gate } from "../../src/lib/forms/http";

const SITE = "https://ergaomnes.in";
const saved = { ...process.env };
const mk = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/contact`, { method: "POST", headers: { origin: SITE, "content-type": "application/json", "x-real-ip": "203.0.113.5", ...headers }, body: JSON.stringify(body) });
const opts = { bucket: "contact" as const, challenge: true, fake: () => ({ ok: true as const, fake: true }) };

function stubCloudflare(result: { success: boolean; hostname?: string } | "down") {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push(String(init.body));
    if (result === "down") throw new Error("net");
    return new Response(JSON.stringify(result));
  });
  return calls;
}

describe("form gate", () => {
  beforeEach(() => {
    (process.env as Record<string, string>).NODE_ENV = "test";
    process.env.TURNSTILE_SECRET_KEY = "real-secret";
    delete process.env.UPSTASH_REDIS_REST_URL;
    (globalThis as { __eoMemoryCounter?: unknown }).__eoMemoryCounter = undefined;
  });
  afterEach(() => { process.env = { ...saved }; vi.unstubAllGlobals(); });

  it("rejects a cross-origin post before doing anything else", async () => {
    const calls = stubCloudflare({ success: true, hostname: "ergaomnes.in" });
    const r = await gate(mk({}, { origin: "https://evil.example" }), SITE, opts);
    expect("response" in r && r.response.status).toBe(403);
    expect(calls).toHaveLength(0);
  });
  it("passes a verified post through", async () => {
    stubCloudflare({ success: true, hostname: "ergaomnes.in" });
    const r = await gate(mk({ name: "x", cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    expect("body" in r).toBe(true);
  });
  it("a filled honeypot gets a fake success and never reaches Cloudflare", async () => {
    const calls = stubCloudflare({ success: true, hostname: "ergaomnes.in" });
    const r = await gate(mk({ website_url: "http://spam.example", cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    expect("response" in r).toBe(true);
    if ("response" in r) { expect(r.response.status).toBe(200); expect(await r.response.json()).toEqual({ ok: true, fake: true }); }
    expect(calls).toHaveLength(0);
  });
  it("a missing or failed challenge is refused", async () => {
    stubCloudflare({ success: false });
    const r1 = await gate(mk({ cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    const r2 = await gate(mk({}), SITE, opts);
    for (const r of [r1, r2]) { expect("response" in r && r.response.status).toBe(403); if ("response" in r) expect(await r.response.json()).toEqual({ ok: false, code: "challenge" }); }
  });
  it("reports unavailable (503) when Cloudflare is down, and in production with no secret", async () => {
    stubCloudflare("down");
    const down = await gate(mk({ cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    expect("response" in down && down.response.status).toBe(503);
    delete process.env.TURNSTILE_SECRET_KEY;
    (process.env as Record<string, string>).NODE_ENV = "production";
    process.env.UPSTASH_REDIS_REST_URL = "https://r.example.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "t";
    process.env.RATE_LIMIT_SALT = "s";
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify([{ result: 1 }, { result: 1 }])));
    const prod = await gate(mk({ cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    expect("response" in prod && prod.response.status).toBe(503);
  });
  it("skips the challenge when the route does not ask for one (credit change)", async () => {
    const calls = stubCloudflare({ success: false });
    const r = await gate(mk({}), SITE, { ...opts, challenge: false });
    expect("body" in r).toBe(true);
    expect(calls).toHaveLength(0);
  });
  it("rate limits with 429 and Retry-After, before reading the body", async () => {
    stubCloudflare({ success: true, hostname: "ergaomnes.in" });
    let last: Awaited<ReturnType<typeof gate>> | null = null;
    for (let i = 0; i < 7; i++) last = await gate(mk({ cf_turnstile_token: "t".repeat(30) }), SITE, opts);
    expect(last && "response" in last && last.response.status).toBe(429);
    if (last && "response" in last) {
      expect(Number(last.response.headers.get("Retry-After"))).toBeGreaterThan(0);
      expect(await last.response.json()).toEqual({ ok: false, code: "rateLimited" });
    }
  });
  it("rejects a wrong content type and an oversized body", async () => {
    stubCloudflare({ success: true, hostname: "ergaomnes.in" });
    const wrong = new Request(`${SITE}/api/contact`, { method: "POST", headers: { origin: SITE, "content-type": "text/plain" }, body: "x" });
    expect("response" in (await gate(wrong, SITE, opts))).toBe(true);
    const big = mk({ message: "x".repeat(25_000) });
    const r = await gate(big, SITE, opts);
    expect("response" in r && r.response.status).toBe(400);
  });
  it("never echoes the body, the address or the token in a response", async () => {
    stubCloudflare({ success: false });
    const r = await gate(mk({ name: "Zoltan Sentinelname", cf_turnstile_token: "TOKENVALUE_" + "t".repeat(30) }), SITE, opts);
    const text = "response" in r ? JSON.stringify(await r.response.json()) + JSON.stringify([...r.response.headers]) : "";
    for (const secret of ["Zoltan", "TOKENVALUE", "203.0.113.5"]) expect(text).not.toContain(secret);
  });
});
