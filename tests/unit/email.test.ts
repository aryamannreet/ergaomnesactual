import { describe, expect, it } from "vitest";
import { subscribe } from "../../src/lib/email/buttondown";
import { sendMail } from "../../src/lib/email/resend";
import { sameOrigin, readJson } from "../../src/lib/forms/http";

const ok = (status = 200, body: unknown = {}) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("Resend client", () => {
  it("is skipped in dev and failed in production when unconfigured", async () => {
    expect(await sendMail({ to: "a@b.co", subject: "s", text: "t" }, { env: { NODE_ENV: "development" } as never })).toBe("skipped");
    expect(await sendMail({ to: "a@b.co", subject: "s", text: "t" }, { env: { NODE_ENV: "production" } as never })).toBe("failed");
  });
  it("strips line breaks from header values and sends plain text only", async () => {
    let sent: Record<string, unknown> = {};
    const f = (async (_u: string, init: RequestInit) => { sent = JSON.parse(String(init.body)); return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    const r = await sendMail({ to: "a@b.co\nBcc: evil@x.y", subject: "Hi\r\nBcc: evil@x.y", text: "<b>body</b>", replyTo: "r@b.co\n" }, { env: { RESEND_API_KEY: "k", MAIL_FROM: "Erga <h@e.in>" } as never, fetchImpl: f });
    expect(r).toBe("sent");
    expect(JSON.stringify(sent)).not.toMatch(/\\n|\\r/);
    expect(sent).not.toHaveProperty("html");
  });
  it("reports failure on an API error or a thrown fetch", async () => {
    const env = { RESEND_API_KEY: "k", MAIL_FROM: "h@e.in" } as never;
    expect(await sendMail({ to: "a@b.co", subject: "s", text: "t" }, { env, fetchImpl: ok(500) })).toBe("failed");
    expect(await sendMail({ to: "a@b.co", subject: "s", text: "t" }, { env, fetchImpl: (async () => { throw new Error("x"); }) as never })).toBe("failed");
  });
});

describe("Buttondown client", () => {
  const env = { BUTTONDOWN_API_KEY: "k" } as never;
  it("requests an unactivated subscriber so the confirmation email is sent", async () => {
    let body: Record<string, unknown> = {};
    const f = (async (_u: string, init: RequestInit) => { body = JSON.parse(String(init.body)); return new Response("{}", { status: 201 }); }) as unknown as typeof fetch;
    expect(await subscribe("a@b.co", { env, fetchImpl: f })).toBe("pending");
    expect(body).toEqual({ email_address: "a@b.co", type: "unactivated" });
  });
  it("answers the same for an address already on the list", async () => {
    expect(await subscribe("a@b.co", { env, fetchImpl: ok(409, { code: "email_already_exists" }) })).toBe("pending");
  });
  it("sets both categories for new opt-ins and preserves existing subscriber data on collision", async () => {
    const fetchImpl = (async (_url: string, request: RequestInit) => {
      expect(JSON.parse(String(request.body))).toEqual({
        email_address: "a@b.co", type: "unactivated", tags: ["Originals", "Publications"],
      });
      expect(new Headers(request.headers).has("X-Buttondown-Collision-Behavior")).toBe(false);
      return new Response(JSON.stringify({ code: "email_already_exists" }), { status: 409 });
    }) as unknown as typeof fetch;
    expect(await subscribe("a@b.co", { env, interest: "both", fetchImpl })).toBe("pending");
  });
  it("fails on other errors and when unconfigured in production", async () => {
    expect(await subscribe("a@b.co", { env, fetchImpl: ok(500) })).toBe("failed");
    expect(await subscribe("a@b.co", { env: { NODE_ENV: "production" } as never })).toBe("failed");
    expect(await subscribe("a@b.co", { env: { NODE_ENV: "development" } as never })).toBe("skipped");
  });
});

describe("request gate", () => {
  const req = (headers: Record<string, string>, body = "{}") => new Request("https://ergaomnes.in/api/x", { method: "POST", headers, body });
  it("accepts only same-origin posts", () => {
    expect(sameOrigin(req({ origin: "https://ergaomnes.in" }), "https://ergaomnes.in")).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.example" }), "https://ergaomnes.in")).toBe(false);
    expect(sameOrigin(req({}), "https://ergaomnes.in")).toBe(false);
  });
  it("reads small JSON objects only", async () => {
    expect(await readJson(req({ "content-type": "application/json" }, '{"a":1}'))).toEqual({ a: 1 });
    expect(await readJson(req({ "content-type": "text/plain" }, '{"a":1}'))).toBeNull();
    expect(await readJson(req({ "content-type": "application/json" }, "[1]"))).toBeNull();
    expect(await readJson(req({ "content-type": "application/json" }, "{bad"))).toBeNull();
    expect(await readJson(req({ "content-type": "application/json" }, JSON.stringify({ a: "x".repeat(30000) })))).toBeNull();
  });
});
