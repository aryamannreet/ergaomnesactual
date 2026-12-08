import { describe, expect, it } from "vitest";
import { read, rel, srcFiles } from "./helpers";

/** Who may import which identity module. Anything else fails the build. */
const importers = (re: RegExp) => srcFiles().filter((f) => re.test(read(f))).map(rel).filter((f) => !f.startsWith("src/lib/identity/")).sort();
const imp = (name: string) => new RegExp(`from\\s+["'][^"']*identity/${name}["']`);

describe("identity module boundaries", () => {
  it("only the pitch flow imports the vault store", () => {
    expect(importers(imp("vault"))).toEqual([
      "src/app/(site)/pitch/status/[token]/page.tsx",
      "src/app/api/pitch/credit/route.ts",
      "src/app/api/pitch/route.ts",
    ]);
  });
  it("only the staff identity routes import access (the only decrypting path)", () => {
    expect(importers(imp("access"))).toEqual(["src/app/api/identity/audit/route.ts", "src/app/api/identity/read/route.ts"]);
  });
  it("nothing outside src/lib/identity imports the audit store or the database adapter", () => {
    expect(importers(imp("audit"))).toEqual([]);
    expect(importers(imp("neon-http"))).toEqual([]);
  });
  it("decrypt() is only called inside src/lib/identity", () => {
    const users = srcFiles().filter((f) => /\bdecrypt\s*\(/.test(read(f))).map(rel).filter((f) => !f.startsWith("src/lib/identity/"));
    expect(users).toEqual([]);
  });
  it("components never import anything from lib/identity except the availability flag", () => {
    const bad = srcFiles().filter((f) => rel(f).startsWith("src/components/")).filter((f) => /identity\//.test(read(f)));
    expect(bad.map(rel)).toEqual([]);
  });
  it("the public status page never imports the decrypting path or reads name/email", () => {
    const page = read(srcFiles().find((f) => rel(f).endsWith("pitch/status/[token]/page.tsx"))!);
    expect(page).not.toMatch(/identity\/(access|audit)/);
    expect(page).not.toMatch(/\b(nameEnc|emailEnc|\.email\b)/);
  });
  it("staff identity routes always verify a Studio user first", () => {
    for (const f of ["src/app/api/identity/read/route.ts", "src/app/api/identity/audit/route.ts"]) {
      const s = read(`${__dirname}/../../${f}`);
      expect(s).toContain("verifyStudioUser");
      expect(s.indexOf("verifyStudioUser")).toBeLessThan(s.search(/readIdentity|readAuditLog/));
    }
  });
});
