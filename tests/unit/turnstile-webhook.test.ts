import { describe, expect, it } from "vitest";
import { verifyTurnstile } from "../../src/lib/security/turnstile";
import { MAX_AGE_MS, sign, verifySignature } from "../../src/lib/security/webhook";
import { ALLOWED_TAGS, tagsForPayload } from "../../src/lib/security/revalidate";

const env = (o: Record<string, string> = {}) => ({ NODE_ENV: "test", ...o }) as unknown as NodeJS.ProcessEnv;
const reply = (body: unknown, ok = true) => (async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })) as unknown as typeof fetch;
const TOKEN = "x".repeat(40);

describe("turnstile", () => {
  it("passes a good token for our host and sends no address", async () => {
    let body = "";
    const f = (async (_u: string, init: RequestInit) => { body = String(init.body); return new Response(JSON.stringify({ success: true, hostname: "ergaomnes.in" })); }) as unknown as typeof fetch;
    expect(await verifyTurnstile(TOKEN, { env: env({ TURNSTILE_SECRET_KEY: "real-secret" }), fetchImpl: f, expectedHost: "ergaomnes.in" })).toBe("ok");
    expect(body).toContain("secret=real-secret");
    expect(body).not.toContain("remoteip");
  });
  it("rejects a token for another hostname, a failed check, and junk tokens", async () => {
    const e = env({ TURNSTILE_SECRET_KEY: "real-secret" });
    expect(await verifyTurnstile(TOKEN, { env: e, fetchImpl: reply({ success: true, hostname: "evil.example" }), expectedHost: "ergaomnes.in" })).toBe("failed");
    expect(await verifyTurnstile(TOKEN, { env: e, fetchImpl: reply({ success: false }), expectedHost: "ergaomnes.in" })).toBe("failed");
    for (const bad of [undefined, "", "short", 123, "y".repeat(3000)]) expect(await verifyTurnstile(bad, { env: e, fetchImpl: reply({ success: true, hostname: "ergaomnes.in" }), expectedHost: "ergaomnes.in" })).toBe("failed");
  });
  it("reports unavailable when Cloudflare errors or is unreachable", async () => {
    const e = env({ TURNSTILE_SECRET_KEY: "real-secret" });
    expect(await verifyTurnstile(TOKEN, { env: e, fetchImpl: reply({}, false), expectedHost: "h" })).toBe("unavailable");
    expect(await verifyTurnstile(TOKEN, { env: e, fetchImpl: (async () => { throw new Error("net"); }) as unknown as typeof fetch, expectedHost: "h" })).toBe("unavailable");
  });
  it("FAILS CLOSED in production without a secret; skips in development", async () => {
    expect(await verifyTurnstile(TOKEN, { env: env({ NODE_ENV: "production" }), expectedHost: "h" })).toBe("unavailable");
    expect(await verifyTurnstile(undefined, { env: env(), expectedHost: "h" })).toBe("skipped");
  });
  it("the always-pass test key is honoured outside production only", async () => {
    const key = "1x00000000000000000000AA";
    const f = reply({ success: true, hostname: "example.com" });
    expect(await verifyTurnstile(TOKEN, { env: env({ TURNSTILE_SECRET_KEY: key }), fetchImpl: f, expectedHost: "localhost:3000" })).toBe("ok");
    expect(await verifyTurnstile(TOKEN, { env: env({ NODE_ENV: "production", TURNSTILE_SECRET_KEY: key }), fetchImpl: f, expectedHost: "ergaomnes.in" })).toBe("failed");
  });
});

describe("webhook signatures", () => {
  const secret = "whsec-test";
  const body = JSON.stringify({ _type: "article", _id: "a1" });
  const now = 1_700_000_000_000;
  it("accepts a correctly signed, fresh request", () => {
    expect(verifySignature(body, sign(body, secret, now), secret, now + 1000)).toBe("ok");
  });
  it("rejects a changed body, a wrong secret, and a stale timestamp", () => {
    const sig = sign(body, secret, now);
    expect(verifySignature(body + " ", sig, secret, now)).toBe("mismatch");
    expect(verifySignature(body, sig, "other", now)).toBe("mismatch");
    expect(verifySignature(body, sig, secret, now + MAX_AGE_MS + 1)).toBe("stale");
  });
  it("rejects missing, malformed and unconfigured cases", () => {
    expect(verifySignature(body, null, secret, now)).toBe("missing");
    expect(verifySignature(body, sign(body, secret, now), undefined, now)).toBe("missing");
    for (const bad of ["", "garbage", "t=abc,v1=zz", `t=${now}`, `t=${now},v1=`, `t=${now},v1=a b`]) expect(["malformed", "missing"]).toContain(verifySignature(body, bad, secret, now));
  });
  it("only known document types can revalidate, and only as their own tag", () => {
    expect(tagsForPayload({ _type: "article" })).toEqual(["article"]);
    expect(tagsForPayload({ _type: "siteText" })).toEqual(["siteText"]);
    for (const bad of [{ _type: "pitch" }, { _type: "identity" }, { _type: ["article"] }, { tags: ["article"] }, null, "x", 5]) expect(tagsForPayload(bad)).toEqual([]);
    expect(ALLOWED_TAGS.has("pitch")).toBe(false);
  });
});

import { it as itSecret, expect as expectSecret } from "vitest";
import { verifyTurnstile as verifyWithSecret } from "../../src/lib/security/turnstile";

itSecret("reports a rejected secret as unavailable, not as a failed visitor", async () => {
  const fetchImpl = (async () => new Response(JSON.stringify({ success: false, "error-codes": ["invalid-input-secret"] }))) as typeof fetch;
  const out = await verifyWithSecret("x".repeat(20), { env: { TURNSTILE_SECRET_KEY: "secret", NODE_ENV: "production" } as unknown as NodeJS.ProcessEnv, fetchImpl, expectedHost: "example.com" });
  expectSecret(out).toBe("unavailable");
});
