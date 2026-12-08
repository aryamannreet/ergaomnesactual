import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { decrypt, encrypt, hashToken, newPitchId, newToken, parseKey } from "../../src/lib/identity/crypto";
import { tokenField } from "../../src/lib/forms/schemas";
import { pitchIdForToken, removeIdentity, storeIdentity, vaultAvailable } from "../../src/lib/identity/vault";

const key = randomBytes(32).toString("base64");

describe("vault crypto", () => {
  it("round-trips and uses a fresh IV each time", () => {
    const k = parseKey(key);
    const a = encrypt("Real Name", k);
    expect(a).not.toContain("Real Name");
    expect(encrypt("Real Name", k)).not.toBe(a);
    expect(decrypt(a, k)).toBe("Real Name");
  });
  it("fails on tampering and on a wrong key", () => {
    const k = parseKey(key);
    const blob = encrypt("secret", k).split(".");
    blob[2] = Buffer.from("tampered").toString("base64url");
    expect(() => decrypt(blob.join("."), k)).toThrow();
    expect(() => decrypt(encrypt("x", k), parseKey(randomBytes(32).toString("base64")))).toThrow();
  });
  it("rejects a key of the wrong size", () => {
    expect(() => parseKey("abc")).toThrow();
    expect(() => parseKey(undefined)).toThrow();
  });
  it("tokens are 256-bit, valid for the form schema, and unique", () => {
    const a = newToken();
    expect(tokenField.safeParse(a).success).toBe(true);
    expect(newToken()).not.toBe(a);
    expect(hashToken(a)).toHaveLength(64);
    expect(newPitchId()).toMatch(/^[a-z2-9]{12}$/);
  });
});

describe("vault store (dev memory adapter)", () => {
  const saved = { ...process.env };
  beforeEach(() => { process.env.VAULT_ENCRYPTION_KEY = key; (process.env as Record<string, string>).NODE_ENV = "test"; });
  afterEach(() => { process.env = { ...saved }; });

  it("finds a pitch by token hash only, and can roll back", async () => {
    expect(vaultAvailable()).toBe(true);
    const token = newToken();
    await storeIdentity({ pitchId: "abc", name: "Real Name", email: "r@example.org", tokenHash: hashToken(token) });
    expect(await pitchIdForToken(hashToken(token))).toBe("abc");
    expect(await pitchIdForToken(hashToken(newToken()))).toBeNull();
    await removeIdentity("abc");
    expect(await pitchIdForToken(hashToken(token))).toBeNull();
  });
  it("in production needs a database as well as the key", () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    delete process.env.DATABASE_URL;
    expect(vaultAvailable()).toBe(false);
    process.env.DATABASE_URL = "postgres://u:p@ep-example.neon.tech/db";
    expect(vaultAvailable()).toBe(true);
    delete process.env.VAULT_ENCRYPTION_KEY;
    expect(vaultAvailable()).toBe(false);
  });
});
