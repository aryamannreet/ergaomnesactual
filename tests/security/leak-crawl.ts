/**
 * Identity leak crawl (runtime). Run against a RUNNING site:  LEAK_BASE_URL=http://localhost:3000 bun tests/security/leak-crawl.ts
 *
 * 1. Seeds a pitch through the real public form API with sentinel values (name, email, pitch title and text).
 *    Those values now exist in the identity vault and the pitch store.
 * 2. Crawls every public surface: all route files found in src/app (discoverRoutes), every same-origin link on every
 *    page, sitemap/robots/feeds/search/OG candidates, each page also as a React Server Components payload, and every API
 *    route with GET. Fails if a sentinel, an encrypted-field name or a secret name appears in any body or header.
 * 3. Checks the anonymous-byline trap: the sample article credited as anonymous must not show the person attached to it.
 * 4. Checks that the private status page shows the pitch but not the name or email, and is not cacheable or indexable.
 * 5. Checks that staff-only identity APIs and the signed webhook refuse anonymous callers.
 * 6. Checks security headers on a page, an API route and the Studio.
 * Exit code 0 = no leak found. Anything else = fix before launch.
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const BASE = (process.env.LEAK_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const ROOT = process.cwd();
const rid = Math.random().toString(16).slice(2, 8);

const S = {
  first: "Zoltan",
  last: `Sentinelname${rid}`,
  email: `sentinel.${rid}@example.invalid`,
  title: `SENTINELTITLE${rid}`,
  pitch: `SENTINELPITCH${rid}`,
};
const SENTINELS = [S.first, S.last, S.email, `sentinel.${rid}`, S.title, S.pitch];
/** Names that must never appear in any public output. */
const FORBIDDEN_MARKERS = ["nameEnc", "emailEnc", "tokenHash", "identity_pitch", "identity_audit", "VAULT_ENCRYPTION_KEY", "SANITY_WRITE_TOKEN", "TURNSTILE_SECRET_KEY", "UPSTASH_REDIS_REST_TOKEN", "RATE_LIMIT_SALT", "SANITY_REVALIDATE_SECRET", "postgres://"];

const failures: string[] = [];
const notes: string[] = [];
const fail = (m: string) => { failures.push(m); };

/** Every route file in src/app turned into a URL path; dynamic and private routes are handled separately. */
export function discoverRoutes(): { pages: string[]; api: string[] } {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = walk(join(ROOT, "src/app")).map((p) => relative(join(ROOT, "src/app"), p).split("\\").join("/"));
  const toPath = (f: string) => "/" + f.replace(/\/?(page|route)\.tsx?$/, "").split("/").filter((s) => !/^\(.*\)$/.test(s)).join("/");
  const pages: string[] = [], api: string[] = [];
  for (const f of files) {
    if (!/(^|\/)(page|route)\.tsx?$/.test(f) || f.startsWith("studio/")) continue;
    const path = toPath(f).replace(/\/$/, "") || "/";
    if (path.includes("[")) continue; // dynamic: reached through links
    (path.startsWith("/api/") ? api : pages).push(path);
  }
  return { pages, api };
}

async function get(path: string, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, { redirect: "manual", headers: { "x-real-ip": `198.51.100.${1 + Math.floor(Math.random() * 250)}`, ...headers } });
  const body = await res.text();
  return { res, body, head: [...res.headers].map(([k, v]) => `${k}: ${v}`).join("\n") };
}

function scan(where: string, body: string, head = "") {
  // A search page may echo the visitor's own query. That reflects the request, it does not read stored data, so the
  // probe query is removed before scanning. Anything else that contains a sentinel still fails.
  let hay = `${head}\n${body}`;
  const q = where.split("?q=")[1]?.replace(/ \[RSC\]$/, "");
  if (q) for (const v of new Set([q, decodeURIComponent(q), encodeURIComponent(decodeURIComponent(q))])) hay = hay.split(v).join("");
  for (const s of SENTINELS) if (hay.includes(s)) fail(`${where}: sentinel "${s}" found`);
  for (const m of FORBIDDEN_MARKERS) if (hay.includes(m)) fail(`${where}: forbidden marker "${m}" found`);
}

async function seed(): Promise<string | null> {
  const res = await fetch(`${BASE}/api/pitch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE, "x-real-ip": `203.0.113.${1 + Math.floor(Math.random() * 250)}` },
    body: JSON.stringify({
      name: `${S.first} ${S.last}`, email: S.email, track: "first-piece", creditMode: "anonymous", workingTitle: S.title,
      pitchText: `${S.pitch} an argument about treaty interpretation that has not been made in this form before now`,
      rights: true, consent: true, website_url: "",
      cf_turnstile_token: process.env.LEAK_TURNSTILE_TOKEN ?? "",
    }),
  });
  const out = (await res.json().catch(() => ({}))) as { ok?: boolean; statusPath?: string };
  return res.ok && out.ok && out.statusPath ? out.statusPath : null;
}

async function main() {
  try { await fetch(BASE, { redirect: "manual" }); } catch { console.error(`Cannot reach ${BASE}. Start the site first.`); process.exit(2); }

  const statusPath = await seed();
  if (!statusPath) { console.error("Could not seed the sentinel pitch through /api/pitch. The leak check would prove nothing, so it fails. Is VAULT_ENCRYPTION_KEY set, and is Turnstile off (dev) or LEAK_TURNSTILE_TOKEN supplied?"); process.exit(2); }

  // ---- crawl ----
  const { pages, api } = discoverRoutes();
  const seedPaths = new Set<string>([...pages, "/sitemap.xml", "/robots.txt", "/feed.xml", "/rss.xml", "/atom.xml", "/og", "/search", `/search?q=${S.first}`, `/search?q=${S.last}`, `/api/search?q=${S.first}`, `/api/search?q=${S.email}`, "/404-leak-check"]);
  const queue = [...seedPaths];
  const seen = new Set<string>();
  let crawled = 0;
  while (queue.length && seen.size < 300) {
    const path = queue.shift()!;
    if (seen.has(path) || path.startsWith("/studio") || path.startsWith("/pitch/status") || path.startsWith("/_next")) continue;
    seen.add(path);
    const { res, body, head } = await get(path);
    crawled++;
    scan(path, body, head);
    const rsc = await get(path, { RSC: "1" });
    scan(`${path} [RSC]`, rsc.body, rsc.head);
    const type = res.headers.get("content-type") ?? "";
    if (res.status === 200 && (type.includes("html") || type.includes("xml"))) {
      for (const m of body.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) if (!m[1].startsWith("//")) queue.push(m[1].split("?")[0]);
      for (const m of body.matchAll(/<loc>([^<]+)<\/loc>/g)) { try { const u = new URL(m[1]); queue.push(u.pathname + u.search); } catch { /* ignore */ } }
      // Share images (og:image, twitter:image) and RSS item links are crawled too. They carry the public site address, so only the path is used.
      for (const m of body.matchAll(/<meta[^>]+(?:property|name)="(?:og|twitter):image"[^>]+content="([^"]+)"/g)) { try { const u = new URL(m[1].replace(/&amp;/g, "&")); queue.push(u.pathname + u.search); } catch { /* ignore */ } }
      for (const m of body.matchAll(/<link>([^<]+)<\/link>/g)) { try { const u = new URL(m[1]); queue.push(u.pathname + u.search); } catch { /* ignore */ } }
    }
  }
  notes.push(`crawled ${crawled} public URLs (each also as an RSC payload)`);

  // ---- API routes: never readable by GET ----
  for (const path of [...api, "/api/search"]) {
    const { res, body, head } = await get(path);
    scan(`GET ${path}`, body, head);
    if (res.status === 200) fail(`GET ${path} returned 200; API routes must be POST-only`);
  }

  // ---- anonymous trap (sample content, development only) ----
  const trap = await get("/writing/sample-reading-a-resolution");
  if (trap.res.status === 200) {
    // Related-article cards on the page legitimately credit other people, so look at the visible byline outside them.
    const visible = trap.body.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<a class="ArticleCard[\s\S]*?<\/a>/g, "");
    if (!visible.includes("Anonymous contributor")) fail("anonymous article does not show the anonymous credit");
    for (const bad of ["Jane Sample", "/author/jane-sample"]) if (visible.includes(bad)) fail(`anonymous article shows "${bad}"`);
    notes.push("anonymous-byline trap checked");
  } else notes.push("anonymous-byline trap skipped (no sample content in this mode)");

  // ---- private status page ----
  const st = await get(statusPath);
  if (st.res.status !== 200 || !st.body.includes(S.title)) fail(`status page did not show the seeded pitch (status ${st.res.status}); seeding or lookup is broken`);
  for (const s of [S.first, S.last, S.email]) if (st.body.includes(s)) fail(`status page reveals identity value "${s}"`);
  for (const m of FORBIDDEN_MARKERS) if (st.body.includes(m)) fail(`status page contains "${m}"`);
  const cc = st.res.headers.get("cache-control") ?? "";
  if (!/no-store|no-cache|private/.test(cc)) fail(`status page is cacheable (Cache-Control: ${cc})`);
  if (!/noindex/.test((st.res.headers.get("x-robots-tag") ?? "") + st.body)) fail("status page is indexable");
  if ((st.res.headers.get("referrer-policy") ?? "") !== "no-referrer") fail("status page does not send Referrer-Policy: no-referrer");

  // ---- staff APIs and webhook refuse anonymous callers ----
  for (const path of ["/api/identity/read", "/api/identity/audit"]) {
    for (const auth of [undefined, "Bearer " + "a".repeat(40)]) {
      const r = await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) }, body: JSON.stringify({ pitchId: "abcdefghjkmn" }) });
      const b = await r.text();
      scan(`POST ${path}`, b);
      if (r.status === 200) fail(`POST ${path} succeeded without a verified staff session`);
    }
  }
  const wh = await fetch(`${BASE}/api/revalidate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _type: "article" }) });
  if (wh.status === 200) fail("POST /api/revalidate accepted an unsigned request");
  const bad = await fetch(`${BASE}/api/revalidate`, { method: "POST", headers: { "Content-Type": "application/json", "sanity-webhook-signature": "t=1,v1=AAAA" }, body: "{}" });
  if (bad.status === 200) fail("POST /api/revalidate accepted a forged signature");

  // ---- headers ----
  for (const [path, must] of [["/", ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"]], ["/api/pitch", ["content-security-policy", "x-content-type-options", "cache-control"]], ["/studio", ["content-security-policy", "x-content-type-options"]]] as const) {
    const r = await fetch(BASE + path, { redirect: "manual" });
    await r.arrayBuffer();
    for (const h of must) if (!r.headers.get(h)) fail(`${path}: missing header ${h}`);
    const csp = r.headers.get("content-security-policy") ?? "";
    if (path === "/" && (!/frame-ancestors 'none'/.test(csp) || !/object-src 'none'/.test(csp))) fail("/: CSP lacks frame-ancestors 'none' or object-src 'none'");
    if (r.headers.get("x-powered-by")) fail(`${path}: x-powered-by is exposed`);
  }

  for (const n of notes) console.log(`  note: ${n}`);
  if (failures.length) { console.error(`\nLEAK CHECK FAILED (${failures.length}):`); for (const f of failures) console.error(`  - ${f}`); process.exit(1); }
  console.log(`\nLeak check passed: no identity value, encrypted-field name or secret name found in ${crawled} public URLs, their RSC payloads, ${api.length} API routes or the private status page.`);
}

if (process.argv[1]?.endsWith("leak-crawl.ts")) await main();
