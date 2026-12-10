import { EMBED_HOSTS } from "../embed-hosts";

/**
 * Content Security Policy and security headers. Pure module (no I/O) so it is unit-tested and shared
 * by next.config.ts. Four scopes with mutually exclusive URL patterns, so a path never receives two policies.
 *
 * Decision (see SECURITY.md): the public site keeps static generation, so there are no per-request nonces.
 * Next.js writes small inline bootstrap scripts into every page; those are allowed with 'unsafe-inline'
 * unless `strictScripts` is on (experimental SRI build, see SECURITY.md). Everything else is locked down.
 */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
const SANITY_IMG = "https://cdn.sanity.io";

export type Scope = "site" | "private" | "preview" | "studio";
export type CspOptions = { scope: Scope; dev?: boolean; strictScripts?: boolean };

const join = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export function buildCsp({ scope, dev = false, strictScripts = false }: CspOptions): string {
  const embeds = EMBED_HOSTS.map((h) => `https://${h}`);
  const d: Record<string, string> = {};

  d["default-src"] = "'self'";
  d["base-uri"] = "'self'";
  d["object-src"] = "'none'";
  d["form-action"] = "'self'";
  d["manifest-src"] = "'self'";

  if (scope === "studio") {
    // The Studio (Sanity) needs inline styles (styled-components), eval-free inline bootstrap and its own hosts.
    // It is behind a Sanity login, not indexed, and renders no visitor-supplied HTML. Re-check in a real browser.
    d["script-src"] = join(["'self'", "'unsafe-inline'", "'unsafe-eval'"]);
    d["style-src"] = "'self' 'unsafe-inline' https://studio-static.sanity.io";
    d["img-src"] = "'self' data: blob: https://*.sanity.io https://lh3.googleusercontent.com https://avatars.githubusercontent.com";
    d["font-src"] = "'self' data: https://studio-static.sanity.io";
    d["connect-src"] = join(["'self'", "https://*.sanity.io", "wss://*.sanity.io", dev && "ws:"]);
    d["frame-src"] = "'self' https://*.sanity.io";
    d["media-src"] = "'self' blob: https://*.sanity.io";
    d["worker-src"] = "'self' blob:";
    d["frame-ancestors"] = "'none'";
  } else {
    d["script-src"] = join(["'self'", !strictScripts && "'unsafe-inline'", TURNSTILE_ORIGIN, dev && "'unsafe-eval'"]);
    d["style-src"] = join(["'self'", dev && "'unsafe-inline'"]);
    // React style={{}} attributes only. Style ELEMENTS and external sheets stay restricted to 'self'.
    d["style-src-attr"] = "'unsafe-inline'";
    d["img-src"] = `'self' data: blob: ${SANITY_IMG}`;
    d["font-src"] = "'self'";
    d["connect-src"] = join(["'self'", dev && "ws:"]);
    d["frame-src"] = [TURNSTILE_ORIGIN, ...embeds].join(" ");
    d["media-src"] = `'self' ${SANITY_IMG}`;
    d["worker-src"] = "'self'";
    // Only /preview may be framed, and only by this origin (the Studio). Owner decision 5.
    d["frame-ancestors"] = scope === "preview" ? "'self'" : "'none'";
  }

  const policy = Object.entries(d).map(([k, v]) => `${k} ${v}`);
  if (!dev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export const PERMISSIONS_POLICY = [
  "accelerometer=()", "autoplay=()", "camera=()", "display-capture=()", "geolocation=()", "gyroscope=()", "magnetometer=()",
  "microphone=()", "midi=()", "payment=()", "publickey-credentials-get=()", "usb=()", "interest-cohort=()", "browsing-topics=()",
].join(", ");

export type Header = { key: string; value: string };

export function securityHeaders(scope: Scope, opts: { dev?: boolean; strictScripts?: boolean } = {}): Header[] {
  const h: Header[] = [
    { key: "Content-Security-Policy", value: buildCsp({ scope, ...opts }) },
    // No `preload`: that is a long-lived commitment the owner should make deliberately (SECURITY.md).
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: scope === "private" || scope === "preview" ? "no-referrer" : "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "Cross-Origin-Opener-Policy", value: scope === "studio" ? "same-origin-allow-popups" : "same-origin" },
    { key: "X-Frame-Options", value: scope === "preview" ? "SAMEORIGIN" : "DENY" },
    { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];
  if (scope === "private" || scope === "studio" || scope === "preview") h.push({ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" });
  if (scope === "private" || scope === "preview") h.push({ key: "Cache-Control", value: "no-store" });
  return h;
}

/**
 * Next.js `headers()` entries. The `site` pattern excludes the other scopes at a path-segment boundary,
 * so "/studio-notes" is still a normal page. Keep these four patterns mutually exclusive.
 */
export const SOURCES: Record<Scope, string> = {
  studio: "/studio/:path*",
  preview: "/preview/:path*",
  private: "/:area(api|pitch)/:path*",
  site: "/((?!(?:studio|preview|api|pitch)(?:/|$)).*)",
};

export function headerRules(opts: { dev?: boolean; strictScripts?: boolean } = {}) {
  return (Object.keys(SOURCES) as Scope[]).map((scope) => ({ source: SOURCES[scope], headers: securityHeaders(scope, opts) }));
}
