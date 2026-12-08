import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ROLES } from "../../src/lib/auth/roles";
import { bearerToken, verifyStudioUser } from "../../src/lib/auth/studio-session";
import { readAuditLog, readIdentity } from "../../src/lib/identity/access";
import { MemoryAudit, PgAudit, type AuditStore } from "../../src/lib/identity/audit";
import { encrypt, hashToken, newToken, parseKey } from "../../src/lib/identity/crypto";
import { PgStore, MemoryStore } from "../../src/lib/identity/vault";
import { neonHttp, type Sql } from "../../src/lib/identity/neon-http";

const keyB64 = randomBytes(32).toString("base64");
const SENTINEL_NAME = "Zoltan Sentinelname";
const SENTINEL_EMAIL = "sentinel.7f3a@example.invalid";

async function seeded() {
  const vault = new MemoryStore();
  const k = parseKey(keyB64);
  await vault.put({ pitchId: "abcdefghjkmn", nameEnc: encrypt(SENTINEL_NAME, k), emailEnc: encrypt(SENTINEL_EMAIL, k), tokenHash: hashToken(newToken()) });
  return { vault, audit: new MemoryAudit(), keyB64 };
}

describe("identity access", () => {
  it("only Admin and Editor-in-Chief can read an identity", async () => {
    for (const role of ROLES) {
      const deps = await seeded();
      const r = await readIdentity({ id: "u1", role }, "abcdefghjkmn", deps);
      if (role === "admin" || role === "editor-in-chief") expect(r).toEqual({ ok: true, name: SENTINEL_NAME, email: SENTINEL_EMAIL });
      else expect(r).toEqual({ ok: false, reason: "forbidden" });
    }
  });
  it("writes an audit row for a read, and for a denied attempt", async () => {
    const deps = await seeded();
    await readIdentity({ id: "eic-1", role: "editor-in-chief" }, "abcdefghjkmn", deps);
    await readIdentity({ id: "ed-1", role: "editor" }, "abcdefghjkmn", deps);
    expect(deps.audit.rows.map((r) => [r.actorId, r.role, r.action, r.recordId])).toEqual([
      ["ed-1", "editor", "denied", "abcdefghjkmn"],
      ["eic-1", "editor-in-chief", "read", "abcdefghjkmn"],
    ]);
  });
  it("audit rows contain no personal data", async () => {
    const deps = await seeded();
    await readIdentity({ id: "a1", role: "admin" }, "abcdefghjkmn", deps);
    const dump = JSON.stringify(deps.audit.rows);
    expect(dump).not.toContain(SENTINEL_NAME);
    expect(dump).not.toContain(SENTINEL_EMAIL);
  });
  it("refuses access when the audit write fails (audit first, then decrypt)", async () => {
    const deps = await seeded();
    const broken: AuditStore = { append: async () => { throw new Error("db down"); }, list: async () => [] };
    expect(await readIdentity({ id: "a1", role: "admin" }, "abcdefghjkmn", { ...deps, audit: broken })).toEqual({ ok: false, reason: "unavailable" });
  });
  it("does not decrypt before the audit row exists", async () => {
    const order: string[] = [];
    const deps = await seeded();
    const vault = { ...deps.vault, getEncrypted: async (id: string) => { order.push("decrypt-source"); return deps.vault.getEncrypted(id); } } as unknown as MemoryStore;
    const audit: AuditStore = { append: async () => { order.push("audit"); }, list: async () => [] };
    await readIdentity({ id: "a1", role: "admin" }, "abcdefghjkmn", { vault, audit, keyB64 });
    expect(order).toEqual(["audit", "decrypt-source"]);
  });
  it("rejects malformed ids and unknown records", async () => {
    const deps = await seeded();
    expect(await readIdentity({ id: "a1", role: "admin" }, "../../etc", deps)).toEqual({ ok: false, reason: "notFound" });
    expect(await readIdentity({ id: "a1", role: "admin" }, "zzzzzzzzzzzz", deps)).toEqual({ ok: false, reason: "notFound" });
  });
  it("the audit log itself is for Admin and EIC and is also audited", async () => {
    const deps = await seeded();
    expect((await readAuditLog({ id: "e", role: "editor" }, 10, deps)).ok).toBe(false);
    const r = await readAuditLog({ id: "a", role: "admin" }, 10, deps);
    expect(r.ok).toBe(true);
    expect(deps.audit.rows[0]).toMatchObject({ actorId: "a", action: "list-audit" });
  });
});

describe("studio session", () => {
  const f = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  const hdr = (t: string) => new Headers({ authorization: `Bearer ${t}` });
  const TOKEN = "sk" + "a".repeat(40);
  it("maps Sanity roles to ours and keeps only the opaque id", async () => {
    const u = await verifyStudioUser(hdr(TOKEN), { projectId: "p", fetchImpl: f(200, { id: "u123", name: "Someone", email: "x@y.z", roles: [{ name: "administrator" }] }) });
    expect(u).toEqual({ id: "u123", role: "admin" });
  });
  it("gives an unknown role the least privilege", async () => {
    const u = await verifyStudioUser(hdr(TOKEN), { projectId: "p", fetchImpl: f(200, { id: "u1", roles: [{ name: "viewer" }] }) });
    expect(u?.role).toBe("contributor");
  });
  it("rejects missing, malformed, refused and unreachable", async () => {
    expect(await verifyStudioUser(new Headers(), { projectId: "p" })).toBeNull();
    expect(bearerToken(hdr("short"))).toBeNull();
    expect(bearerToken(new Headers({ authorization: "Basic abc" }))).toBeNull();
    expect(await verifyStudioUser(hdr(TOKEN), { projectId: "p", fetchImpl: f(401, {}) })).toBeNull();
    expect(await verifyStudioUser(hdr(TOKEN), { projectId: "p", fetchImpl: f(200, { nope: true }) })).toBeNull();
    expect(await verifyStudioUser(hdr(TOKEN), { projectId: "p", fetchImpl: (async () => { throw new Error("x"); }) as unknown as typeof fetch })).toBeNull();
    expect(await verifyStudioUser(hdr(TOKEN), { projectId: "" })).toBeNull();
  });
  it("asks Sanity, with the caller's own token, not anything the client claims", async () => {
    let url = "", auth = "";
    const spy = (async (u: string, init: RequestInit) => { url = u; auth = (init.headers as Record<string, string>).Authorization; return new Response(JSON.stringify({ id: "u", roles: [] })); }) as unknown as typeof fetch;
    await verifyStudioUser(hdr(TOKEN), { projectId: "proj1", apiVersion: "2026-01-01", fetchImpl: spy });
    expect(url).toBe("https://proj1.api.sanity.io/v2026-01-01/users/me");
    expect(auth).toBe(`Bearer ${TOKEN}`);
  });
});

describe("postgres adapters bind every value as a parameter", () => {
  function recorder() {
    const calls: { text: string; params: string[] }[] = [];
    const sql: Sql = { query: async (text, params = []) => { calls.push({ text, params }); return []; } };
    return { sql, calls };
  }
  it("vault store: fixed SQL, values only in params", async () => {
    const { sql, calls } = recorder();
    const evil = "x'; DROP TABLE identity_pitch; --";
    const s = new PgStore(sql);
    await s.put({ pitchId: evil, nameEnc: "n", emailEnc: "e", tokenHash: "h" });
    await s.pitchIdByTokenHash(evil);
    await s.getEncrypted(evil);
    await s.remove(evil);
    for (const c of calls) { expect(c.text).not.toContain("DROP"); expect(c.text).not.toContain(evil); expect(c.params[0]).toBe(evil); expect(c.text).toMatch(/\$1/); }
  });
  it("audit store: fixed SQL, limit is clamped", async () => {
    const { sql, calls } = recorder();
    await new PgAudit(sql).append({ actorId: "a'; --", role: "admin", action: "read", recordId: "r" });
    await new PgAudit(sql).list(99999);
    expect(calls[0].text).not.toContain("a'");
    expect(calls[1].params).toEqual(["500"]);
  });
  it("neon http sends parameters in the body and never echoes a failure body", async () => {
    let seen: { url: string; headers: Record<string, string>; body: string } | null = null;
    const ok = (async (url: string, init: RequestInit) => { seen = { url, headers: init.headers as Record<string, string>, body: String(init.body) }; return new Response(JSON.stringify({ rows: [["a"]] })); }) as unknown as typeof fetch;
    const rows = await neonHttp("postgres://u:pw@ep-x.neon.tech/db?sslmode=require", ok).query("SELECT $1", ["v"]);
    expect(rows).toEqual([["a"]]);
    expect(seen!.url).toBe("https://ep-x.neon.tech/sql");
    expect(JSON.parse(seen!.body)).toEqual({ query: "SELECT $1", params: ["v"] });
    const bad = (async () => new Response("secret row value", { status: 500 })) as unknown as typeof fetch;
    await expect(neonHttp("postgres://u:pw@ep-x.neon.tech/db", bad).query("SELECT 1")).rejects.toThrow(/^vault query failed$/);
  });
});

