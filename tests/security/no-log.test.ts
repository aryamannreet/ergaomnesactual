import { describe, expect, it } from "vitest";
import { read, rel, srcFiles } from "./helpers";

/** No-log rules for the pitch, contact, newsletter, sign-in and anonymous flows (CLAUDE.md, Anonymity). */
describe("no logging of personal data", () => {
  const files = srcFiles();
  it("no console output anywhere except the fixed-event logger", () => {
    const bad = files.filter((f) => !rel(f).endsWith("src/lib/forms/http.ts")).filter((f) => /\bconsole\s*\./.test(read(f)));
    expect(bad.map(rel)).toEqual([]);
  });
  it("logEvent is only ever called with a fixed string literal", () => {
    for (const f of files) {
      for (const m of read(f).matchAll(/logEvent\(([^)]*)\)/g)) {
        if (rel(f).endsWith("forms/http.ts") && /event: string/.test(m[0])) continue;
        expect(m[1], `${rel(f)}: ${m[0]}`).toMatch(/^"[a-z]+\.[a-z_]+"$/);
      }
    }
  });
  it("addresses are read in one file only (the rate limiter), and user agents nowhere", () => {
    const ip = files.filter((f) => /x-forwarded-for|x-real-ip|x-vercel-forwarded-for|request\.ip\b/i.test(read(f))).map(rel);
    expect(ip).toEqual(["src/lib/security/ratelimit.ts"]);
    expect(files.filter((f) => /user-agent/i.test(read(f))).map(rel)).toEqual([]);
  });
  it("the Turnstile call never forwards an address", () => {
    const code = read(files.find((f) => rel(f).endsWith("security/turnstile.ts"))!).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/remoteip/);
  });
  it("route handlers never read cookies or the full header set into a log or a response", () => {
    for (const f of files.filter((f) => rel(f).startsWith("src/app/api/"))) {
      const s = read(f);
      expect(s, rel(f)).not.toMatch(/JSON\.stringify\(\s*(request|req)\b/);
      expect(s, rel(f)).not.toMatch(/\bcookies\(\)/);
    }
  });
  it("the Buttondown call sends the address and selected mailing categories only", () => {
    const s = read(files.find((f) => rel(f).endsWith("email/buttondown.ts"))!);
    expect(s).toContain("JSON.stringify({ email_address: email, type: \"unactivated\", tags })");
    expect(s).not.toMatch(/ip_address|referrer_url|X-Buttondown-Collision-Behavior/);
  });
  it("staff pitch notices carry no name, email or pitch text", () => {
    const s = read(files.find((f) => rel(f).endsWith("api/pitch/route.ts"))!);
    const notice = /subject: "New pitch received", text: `([^`]*)`/.exec(s)?.[1] ?? "";
    expect(notice).toBeTruthy();
    expect(notice).not.toMatch(/input\.(name|email|pitchText|workingTitle|penName)/);
  });
});
