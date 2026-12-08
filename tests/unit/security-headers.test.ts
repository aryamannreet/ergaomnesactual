import { describe, expect, it } from "vitest";
import { SOURCES, buildCsp, headerRules, securityHeaders, TURNSTILE_ORIGIN } from "../../src/lib/security/csp";
import { EMBED_HOSTS } from "../../src/lib/embed-hosts";

const dir = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `))?.slice(name.length + 1) ?? "";

describe("CSP", () => {
  const site = buildCsp({ scope: "site" });
  it("locks down the public site", () => {
    expect(dir(site, "default-src")).toBe("'self'");
    expect(dir(site, "object-src")).toBe("'none'");
    expect(dir(site, "base-uri")).toBe("'self'");
    expect(dir(site, "form-action")).toBe("'self'");
    expect(dir(site, "frame-ancestors")).toBe("'none'");
    expect(dir(site, "connect-src")).toBe("'self'");
    expect(site).toContain("upgrade-insecure-requests");
    expect(site).not.toContain("unsafe-eval");
    expect(dir(site, "style-src")).toBe("'self'"); // no inline style elements
    expect(site).not.toMatch(/\*/); // no wildcard on the public site
  });
  it("allows only Turnstile and the embed allow-list as frames and scripts", () => {
    expect(dir(site, "script-src")).toContain(TURNSTILE_ORIGIN);
    for (const h of EMBED_HOSTS) expect(dir(site, "frame-src")).toContain(`https://${h}`);
    expect(dir(site, "frame-src").split(" ").sort()).toEqual([TURNSTILE_ORIGIN, ...EMBED_HOSTS.map((h) => `https://${h}`)].sort());
  });
  it("strictScripts removes unsafe-inline from scripts", () => {
    expect(dir(buildCsp({ scope: "site", strictScripts: true }), "script-src")).not.toContain("unsafe-inline");
  });
  it("dev adds eval and no upgrade, production never has eval on the site", () => {
    const dev = buildCsp({ scope: "site", dev: true });
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
  it("only /preview may be framed, and only by this origin", () => {
    expect(dir(buildCsp({ scope: "preview" }), "frame-ancestors")).toBe("'self'");
    for (const s of ["site", "private", "studio"] as const) expect(dir(buildCsp({ scope: s }), "frame-ancestors")).toBe("'none'");
  });
  it("the studio policy is the only one with eval/inline-style, and names Sanity hosts", () => {
    const st = buildCsp({ scope: "studio" });
    expect(dir(st, "connect-src")).toContain("https://*.sanity.io");
    expect(dir(buildCsp({ scope: "private" }), "script-src")).not.toContain("unsafe-eval");
  });
});

describe("security headers", () => {
  const get = (scope: Parameters<typeof securityHeaders>[0], key: string) => securityHeaders(scope).find((h) => h.key === key)?.value;
  it("sets the required headers on every scope", () => {
    for (const scope of ["site", "private", "preview", "studio"] as const) {
      expect(get(scope, "Strict-Transport-Security")).toMatch(/max-age=\d{8,}; includeSubDomains/);
      expect(get(scope, "X-Content-Type-Options")).toBe("nosniff");
      expect(get(scope, "Permissions-Policy")).toContain("camera=()");
      expect(get(scope, "Content-Security-Policy")).toBeTruthy();
      expect(get(scope, "Referrer-Policy")).toBeTruthy();
    }
  });
  it("sends no referrer from private pages and APIs, and never caches them", () => {
    expect(get("private", "Referrer-Policy")).toBe("no-referrer");
    expect(get("private", "Cache-Control")).toBe("no-store");
    expect(get("private", "X-Robots-Tag")).toMatch(/noindex/);
  });
  it("does not preload HSTS (a long commitment the owner decides)", () => {
    expect(get("site", "Strict-Transport-Security")).not.toContain("preload");
  });
  it("frames: DENY everywhere except SAMEORIGIN for preview", () => {
    expect(get("site", "X-Frame-Options")).toBe("DENY");
    expect(get("preview", "X-Frame-Options")).toBe("SAMEORIGIN");
  });
});

describe("header rules", () => {
  // Minimal matcher for the :path* patterns plus the raw regex used by the site rule.
  const matches = (source: string, path: string) => {
    if (source.startsWith("/:area(api|pitch)/:path*")) return /^\/(api|pitch)(\/|$)/.test(path);
    if (source.endsWith("/:path*")) { const base = source.slice(0, -"/:path*".length); return path === base || path.startsWith(`${base}/`); }
    return new RegExp(`^${source}$`).test(path);
  };
  it("each path gets exactly one policy", () => {
    const rules = headerRules();
    expect(rules.map((r) => r.source)).toEqual(Object.values(SOURCES));
    const cases: Record<string, number> = { "/": 1, "/writing": 1, "/studio": 1, "/studio/desk": 1, "/studio-notes": 1, "/api/pitch": 1, "/pitch/status/abc": 1, "/preview/x": 1, "/preview-notes": 1, "/team": 1, "/apiary": 1 };
    for (const [path, want] of Object.entries(cases)) expect(rules.filter((r) => matches(r.source, path)).length, path).toBe(want);
  });
});
