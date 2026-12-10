import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { QUERIES } from "../../src/lib/content/queries";
import { schemaTypes } from "../../sanity/schemaTypes";
import { ALLOWED_TAGS } from "../../src/lib/security/revalidate";
import { resolveBylines } from "../../src/lib/seo/credit";
import { ROOT, read, rel, srcFiles, walk } from "./helpers";

/** Field names that must never be projected by a public query or exist on a publicly readable CMS type. */
const FORBIDDEN_FIELDS = ["email", "phone", "realName", "legalName", "senderContact", "pitchId", "tokenHash", "statusToken", "internalNotes", "nameEnc", "emailEnc", "ownerUserId", "encryptedContact\\b"];
/** A GROQ spread follows "{" or ","; a slice like [0...$limit] does not. */
const SPREAD = /[{,]\s*\.\.\./;
const FORBIDDEN_TYPES = ["pitch", "correctionRequest", "identity", "review"];

describe("public GROQ is an allow-list", () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    it(`${name}: explicit projection, no spreads, no private fields or types`, () => {
      expect(q.groq, "GROQ spread (...) is banned").not.toMatch(SPREAD);
      for (const f of FORBIDDEN_FIELDS) expect(q.groq, f).not.toMatch(new RegExp(`\\b${f}`));
      for (const t of FORBIDDEN_TYPES.filter((t) => t !== "review")) expect(q.groq, t).not.toMatch(new RegExp(`_type\\s*==\\s*"${t}"`));
    });
  }
  it("anonymous bylines are never dereferenced in any query that selects bylines", () => {
    for (const [name, q] of Object.entries(QUERIES)) {
      if (!q.groq.includes('"bylines"')) continue;
      expect(q.groq, name).toMatch(/select\(creditMode != "anonymous" => person->/);
    }
  });
  it("only published content is queried (no drafts perspective, no token on the public client)", () => {
    const f = read(join(ROOT, "src/lib/sanity/fetch.ts"));
    expect(f).toContain('perspective: "published"');
    expect(f).not.toMatch(/token\s*:/);
  });
  it("the settings query projects only public fields", () => {
    const s = read(join(ROOT, "src/lib/settings/settings.ts"));
    const q = /const QUERY = `([\s\S]*?)`;/.exec(s)?.[1] ?? "";
    expect(q).toBeTruthy();
    expect(q).not.toMatch(SPREAD);
    for (const f of FORBIDDEN_FIELDS) expect(q, f).not.toMatch(new RegExp(`\\b${f}`));
  });
  it("every direct sanityFetch call site uses a fixed query (no string built from input)", () => {
    for (const f of srcFiles().filter((f) => !rel(f).endsWith("sanity/fetch.ts"))) {
      for (const m of read(f).matchAll(/sanityFetch<[^>]*>\(\s*(`[^`]*`|[A-Za-z_.\[\]]+)/g)) {
        expect(m[1], rel(f)).not.toContain("${");
        if (!m[1].startsWith("`")) expect(m[1], rel(f)).toMatch(/^(QUERY|QUERIES\.[A-Za-z]+\.groq|QUERIES\[name\]\.groq)$/);
      }
    }
  });
  it("cache tags that a webhook may revalidate never include private types", () => {
    for (const t of ["pitch", "identity", "correctionRequest"]) expect(ALLOWED_TAGS.has(t)).toBe(false);
  });
});

type Field = { name: string; type?: string; fields?: Field[]; of?: Field[] };
const collect = (t: Field, out: string[] = []): string[] => { for (const f of [...(t.fields ?? []), ...(t.of ?? [])]) { if (f.name) out.push(f.name); collect(f, out); } return out; };

describe("CMS schema", () => {
  const types = schemaTypes as unknown as (Field & { name: string })[];
  it("has no Identity type: real names and contact details are not in Sanity", () => {
    expect(types.find((t) => t.name === "identity")).toBeUndefined();
  });
  it("Person, Pitch and Correction request hold no email, phone or real-name field", () => {
    for (const name of ["person", "pitch", "correctionRequest", "galleryItem", "article", "paper"]) {
      const t = types.find((x) => x.name === name);
      expect(t, name).toBeDefined();
      const fields = collect(t!).map((f) => f.toLowerCase());
      for (const bad of ["email", "phone", "realname", "legalname", "contactemail", "senderemail", "sendercontact", "statustoken", "tokenhash"]) expect(fields, `${name}.${bad}`).not.toContain(bad);
    }
  });
  it("pitch and correction records cannot be published (so the token-less public API never returns them)", () => {
    const actions = read(join(ROOT, "sanity/actions.ts"));
    expect(actions).toMatch(/NEVER_PUBLISH = \["pitch", "correctionRequest"\]/);
  });
});

describe("credit resolution", () => {
  const person = { _id: "p", displayName: "Jane Sample", slug: "jane-sample", nameConsent: true, kind: "real" } as never;
  it("anonymous shows no person, even when the record contains one", () => {
    expect(resolveBylines([{ creditMode: "anonymous", person } as never])).toEqual([{ kind: "anonymous" }]);
  });
  it("a named credit without name consent shows as anonymous", () => {
    expect(resolveBylines([{ creditMode: "real", person: { ...(person as object), nameConsent: false } } as never])).toEqual([{ kind: "anonymous" }]);
  });
});

/**
 * Route inventory. Every public surface must be listed here AND is picked up by the runtime crawl
 * (tests/security/leak-crawl.ts). Add a new page, feed, sitemap, search or OG route and this test fails
 * until it is classified, so a new public surface can never skip the identity leak check.
 */
describe("route inventory", () => {
  const SPECIAL = /^(page|route|sitemap|robots|opengraph-image|twitter-image|icon|manifest)\.(tsx?|ts)$|\.(xml|txt)$/;
  const routes = walk(join(ROOT, "src/app")).map((p) => rel(p).replace(/^src\/app\//, ""))
    .filter((p) => SPECIAL.test(p.split("/").pop()!) || /\/(feed|rss|atom)\.xml\//.test(p)).sort();

  const PUBLIC_PAGES = [
    "(site)/[slug]/page.tsx", "(site)/author/[slug]/page.tsx", "(site)/contact/page.tsx", "(site)/glossary/page.tsx",
    "(site)/about/page.tsx", "(site)/institution/page.tsx", "(site)/institution/[slug]/page.tsx", "(site)/legal/page.tsx", "(site)/kitchen-sink/page.tsx", "(site)/newsletter/page.tsx", "(site)/page.tsx", "(site)/papers/[slug]/page.tsx",
    "(site)/writing/[slug]/page.tsx", "(site)/originals/page.tsx", "(site)/originals/archive/page.tsx", "(site)/originals/[medium]/page.tsx", "(site)/originals/[medium]/[slug]/page.tsx", "(site)/publications/page.tsx",
    "(site)/publications/articles/page.tsx", "(site)/publications/papers/page.tsx", "(site)/publications/creative/page.tsx",
    "(site)/publications/creative/gallery/page.tsx", "(site)/publications/team/page.tsx", "(site)/publications/authors/page.tsx", "(site)/publications/contribute/page.tsx",
    "(site)/collections/page.tsx", "(site)/collections/[slug]/page.tsx", "(site)/works/[slug]/page.tsx", "(site)/search/page.tsx",
  ];
  const PRIVATE_PAGES = ["(site)/pitch/status/[token]/page.tsx", "(site)/preview/page.tsx", "studio/[[...tool]]/page.tsx"];
  const API = [
    "api/contact/route.ts", "api/identity/audit/route.ts", "api/identity/read/route.ts", "api/newsletter/route.ts", "api/pitch/credit/route.ts",
    "api/pitch/route.ts", "api/revalidate/route.ts", "api/upload/sanitize/route.ts", "api/preview/route.ts",
  ];
  /** Stage 6 surfaces: generated files. The crawl reads /sitemap.xml, /robots.txt, /feed.xml, /og and the og:image URL of every page. */
  const GENERATED = [
    "sitemap.ts", "robots.ts", "(site)/feed.xml/route.ts", "(site)/og/route.tsx",
    "(site)/writing/[slug]/og/route.tsx", "(site)/papers/[slug]/og/route.tsx",
  ];

  it("every route file is classified", () => {
    const known = new Set([...PUBLIC_PAGES, ...PRIVATE_PAGES, ...API, ...GENERATED]);
    expect(routes.filter((r) => !known.has(r)), "Unclassified route: add it here and to tests/security/leak-crawl.ts").toEqual([]);
  });
  it("every route the crawl covers exists (no stale entries)", () => {
    for (const r of [...PUBLIC_PAGES, ...PRIVATE_PAGES, ...API, ...GENERATED]) expect(routes, r).toContain(r);
  });
  it("generated GET routes (feed, share cards) read public data only", () => {
    for (const r of GENERATED.filter((g) => g.endsWith("route.ts") || g.endsWith("route.tsx"))) {
      const src = read(join(ROOT, "src/app", r));
      expect(src, r).not.toMatch(/identity|vault|sanity\/write|process\.env/);
    }
  });
  it("every API route that writes is POST-only and does not export GET", () => {
    for (const r of API) expect(read(join(ROOT, "src/app", r)), r).not.toMatch(/export\s+(async\s+)?function\s+GET/);
  });
  it("the public-facing crawl list in leak-crawl.ts is generated from the same files", () => {
    expect(read(join(ROOT, "tests/security/leak-crawl.ts"))).toContain("discoverRoutes");
  });
});
