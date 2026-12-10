import { describe, expect, it } from "vitest";
import { join } from "node:path";
import type { ArticleView, PaperView } from "../../src/lib/content/repo";
import type { PersonDTO } from "../../src/lib/content/types";
import type { Credit } from "../../src/lib/seo/credit";
import { buildRss, xmlEscape } from "../../src/lib/seo/feed";
import { articleJsonLd, authorsFor, paperJsonLd, serializeJsonLd, siteJsonLd } from "../../src/lib/seo/jsonld";
import { buildSitemap } from "../../src/lib/seo/sitemap";
import { ROOT, read, rel, srcFiles } from "../security/helpers";

const person = (over: Partial<PersonDTO> = {}): PersonDTO => ({
  _id: "p1", displayName: "Pen Name", kind: "pen", slug: "pen-name", tier: "contributor", role: undefined, bio: undefined, section: undefined, nameConsent: true, photo: null, links: [], sortOrder: 1, ...over,
});
const named: Credit = { kind: "person", person: person(), mode: "pen" };
const anon: Credit = { kind: "anonymous" };

const article = (credits: Credit[]) => ({
  id: "a1", slug: "a-piece", href: "/writing/a-piece", title: "A piece </script><b>", label: "analysis", lede: "Lede & more", publishedAt: "2026-12-01T09:00:00Z",
  section: { name: "Law", slug: "law" }, credits,
}) as unknown as ArticleView;

describe("JSON-LD", () => {
  it("anonymous credits name the publisher and never a person or a link", () => {
    const ld = articleJsonLd(article([anon]), "Erga Omnes");
    expect(ld.author).toEqual({ "@type": "Organization", name: "Erga Omnes", url: "https://ergaomnes.aryamannreet.in/" });
    expect(JSON.stringify(ld)).not.toContain("/author/");
  });
  it("pen and real credits name the public profile and link its author page", () => {
    expect(authorsFor([named], "Erga Omnes")).toEqual([{ "@type": "Person", name: "Pen Name", url: "https://ergaomnes.aryamannreet.in/author/pen-name" }]);
  });
  it("a mixed byline keeps named authors and adds the publisher once for any number of anonymous credits", () => {
    const list = authorsFor([named, anon, anon], "Erga Omnes");
    expect(list).toHaveLength(2);
  });
  it("an empty byline falls back to the publisher", () => {
    expect(authorsFor([], "Erga Omnes")).toEqual([{ "@type": "Organization", name: "Erga Omnes", url: "https://ergaomnes.aryamannreet.in/" }]);
  });
  it("the serialised text cannot close the script element", () => {
    const text = serializeJsonLd(articleJsonLd(article([named]), "Erga Omnes"));
    expect(text).not.toMatch(/[<>&]/);
    expect(text).not.toContain("</script>");
    expect(JSON.parse(text).headline).toBe("A piece </script><b>"); // round-trips unchanged
  });
  it("paper data uses ScholarlyArticle and omits identifier when there is no DOI", () => {
    const p = { id: "x", slug: "p", href: "/papers/p", title: "T", abstract: "Abs", keywords: ["k"], credits: [anon], section: null, publishedAt: "2026-01-01", doi: undefined, licence: undefined } as unknown as PaperView;
    const ld = paperJsonLd(p, "Erga Omnes");
    expect(ld["@type"]).toBe("ScholarlyArticle");
    expect(ld).not.toHaveProperty("identifier");
  });
  it("the home page graph declares no search action (there is no search endpoint)", () => {
    expect(JSON.stringify(siteJsonLd("Erga Omnes", "Tag"))).not.toContain("SearchAction");
  });
  it("dangerouslySetInnerHTML is used in exactly one file", () => {
    const users = srcFiles().filter((f) => /dangerouslySetInnerHTML/.test(read(f))).map(rel);
    expect(users).toEqual(["src/components/JsonLd/JsonLd.tsx"]);
  });
});

describe("RSS", () => {
  const base = { title: "Erga & Omnes", description: "d", siteUrl: "https://ergaomnes.aryamannreet.in/", feedUrl: "https://ergaomnes.aryamannreet.in/feed.xml" };
  it("escapes XML and strips forbidden control characters", () => {
    expect(xmlEscape(`a & <b> "c" 'd'\u0000\u0008`)).toBe("a &amp; &lt;b&gt; &quot;c&quot; &apos;d&apos;");
  });
  it("lists articles with the anonymous label as creator and no email addresses", () => {
    const xml = buildRss({ ...base, items: [{ title: "T <1>", url: "https://ergaomnes.aryamannreet.in/writing/t", date: "2026-12-01T09:00:00Z", summary: "S", section: "Law", creators: ["Anonymous contributor"] }] });
    expect(xml).toContain("<dc:creator>Anonymous contributor</dc:creator>");
    expect(xml).toContain("<title>T &lt;1&gt;</title>");
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate>");
    expect(xml).not.toMatch(/@/);
  });
  it("drops items with an invalid date instead of emitting a broken feed", () => {
    const xml = buildRss({ ...base, items: [{ title: "Bad", url: "https://ergaomnes.aryamannreet.in/x", date: "not a date", creators: [] }] });
    expect(xml).not.toContain("<item>");
    expect(xml).not.toContain("lastBuildDate");
  });
});

describe("sitemap", () => {
  const input = {
    articles: [{ slug: "a", date: "2026-12-01T09:00:00Z" }],
    papers: [{ slug: "p", date: "2026-11-01" }],
    authors: ["pen-name"],
    pages: [{ slug: "terms" }, { slug: "studio" }, { slug: "feed.xml" }],
  };
  const urls = buildSitemap(input).map((e) => e.url);
  it("lists public pages, pieces, author pages and custom pages", () => {
    for (const path of ["/", "/publications", "/writing/a", "/papers/p", "/author/pen-name", "/terms"]) expect(urls).toContain(`https://ergaomnes.aryamannreet.in${path === "/" ? "/" : path}`);
  });
  it("never lists reserved slugs, private areas or the dev page", () => {
    expect(urls.join(" ")).not.toMatch(/\/(studio|api|pitch|preview|kitchen-sink|feed\.xml)/);
  });
  it("has no duplicate URLs", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe("share cards", () => {
  it("OG renderers and the feed import only public data modules, never identity code", () => {
    const files = [
      "src/lib/seo/og.tsx", "src/lib/seo/feed.ts", "src/lib/seo/jsonld.ts", "src/lib/seo/sitemap.ts", "src/app/sitemap.ts", "src/app/robots.ts",
      "src/app/(site)/feed.xml/route.ts", "src/app/(site)/og/route.tsx", "src/app/(site)/writing/[slug]/og/route.tsx", "src/app/(site)/papers/[slug]/og/route.tsx", "src/lib/seo/meta.ts",
    ];
    const imports = (src: string) => [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
    for (const f of files) {
      const src = read(join(ROOT, f));
      expect(imports(src).filter((i) => /identity|vault|sanity\/write/.test(i)), f).toEqual([]);
      expect(src, f).not.toMatch(/process\.env\.(?!NEXT_PUBLIC)/);
    }
  });
});
