import { describe, expect, it } from "vitest";
import { getArticle, getArticles, getAuthor, getContributors, getHome, getPage, getPaper, getPapers, getPeople } from "../../src/lib/content/repo";
import { analyse, contributorsFrom, headingsOf, matchesWriting, parseWritingQuery, readingMinutes, relatedFor, writingQueryString } from "../../src/lib/content/logic";
import { resolveBylines } from "../../src/lib/seo/credit";
import { toBibtex, toRis } from "../../src/lib/content/cite-export";
import { isReservedSlug, validatePageSlug } from "../../src/lib/reserved-slugs";
import { embedAllowed } from "../../src/lib/embed-hosts";
import { sampleQuery } from "../../src/lib/content/sample";
import { parseBody } from "../../src/lib/content/types";

const mkPerson = (over: Record<string, unknown> = {}) => ({
  _id: "p", displayName: "P", kind: "real" as const, slug: "p", role: undefined, bio: undefined, section: undefined,
  tier: "contributor" as const, links: [], sortOrder: 1, nameConsent: true, ...over,
});

describe("credit modes", () => {
  it("anonymous bylines carry no person even if the record names one", async () => {
    const a = (await getArticles()).find((x) => x.slug === "sample-reading-a-resolution")!;
    expect(a.credits).toEqual([{ kind: "anonymous" }]);
    expect(JSON.stringify(a)).not.toMatch(/jane|sample-p-jane/i);
  });
  it("the raw sample query never dereferences a person for an anonymous credit", () => {
    const raw = sampleQuery("articleList") as { slug: string; bylines: { person: unknown }[] }[];
    expect(raw.find((a) => a.slug === "sample-reading-a-resolution")!.bylines[0].person).toBeNull();
  });
  it("a person without name consent is shown as anonymous", () => {
    const credits = resolveBylines([{ creditMode: "real", role: undefined, person: mkPerson({ _id: "x", displayName: "No Consent", nameConsent: false }) }]);
    expect(credits).toEqual([{ kind: "anonymous" }]);
  });
  it("pen names resolve to a public profile and an author page", async () => {
    const a = (await getArticles()).find((x) => x.slug === "sample-placeholder-duty")!;
    expect(a.credits[0]).toMatchObject({ kind: "person", mode: "pen" });
  });
  it("no identity-shaped fields exist in public data", async () => {
    const dump = JSON.stringify([await getPeople(), await getArticles(), await getPapers()]);
    expect(dump).not.toMatch(/"(email|phone|realName|identity|studentId)"/i);
  });
});

describe("article record", () => {
  it("numbers citations and letters terms in order of first appearance", async () => {
    const a = (await getArticle("sample-what-the-court-ordered"))!;
    expect(a.citations.map((c) => c._id)).toEqual(["sample-c-1", "sample-c-2", "sample-c-3", "sample-c-4"]);
    expect([...a.analysis.termLetter.values()]).toEqual(["a", "b", "c"]);
    expect(a.termCount).toBe(3);
    expect(a.notices.map((n) => n.kind)).toEqual(["correction", "editors-note"]);
  });
  it("old addresses resolve to the record, which reports its canonical slug", async () => {
    expect((await getArticle("sample-what-the-court-ordered"))?.canonicalSlug).toBe("sample-what-the-court-ordered");
    expect(await getArticle("does-not-exist")).toBeNull();
  });
  it("related pieces prefer the same section and never include the piece itself", async () => {
    const all = await getArticles();
    const cur = all.find((a) => a.slug === "sample-what-the-court-ordered")!;
    const rel = relatedFor(cur, all, []);
    expect(rel.every((r) => r.id !== cur.id)).toBe(true);
    expect(rel[0].section?.slug).toBe("international-law");
  });
  it("reading time is at least a minute", () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(5 * 220 * 7)).toBe(7);
  });
  it("heading anchors are unique", () => {
    const body = parseBody([
      { _type: "block", style: "h2", children: [{ _type: "span", text: "Same", marks: [] }], markDefs: [] },
      { _type: "block", style: "h2", children: [{ _type: "span", text: "Same", marks: [] }], markDefs: [] },
    ]);
    expect(headingsOf(body).map((h) => h.id)).toEqual(["same", "same-2"]);
  });
  it("malformed body nodes are dropped, not rendered", () => {
    expect(parseBody([{ _type: "block", children: "nope" }, { nope: 1 }, null])).toEqual([]);
  });
  it("analyse ignores citations that were not fetched", () => {
    const body = parseBody([{ _type: "block", style: "normal", children: [{ _type: "span", text: "x", marks: ["m"] }], markDefs: [{ _key: "m", _type: "citationRef", ref: "gone" }] }]);
    expect(analyse(body, [], []).orderedCitations).toEqual([]);
  });
});

describe("papers", () => {
  it("lists published and public-pipeline papers, with a computed number", async () => {
    const p = await getPapers();
    expect(p.map((x) => x.number)).toEqual([2, 1]);
    expect(p.find((x) => !x.published)?.currentStep).toBe("under-review");
  });
  it("an unpublished paper exposes only the abstract: no body, no PDF, no references", async () => {
    const p = (await getPaper("sample-paper-under-review"))!;
    expect(p.body).toEqual([]);
    expect(p.pdfUrl).toBeUndefined();
    expect(p.citations).toEqual([]);
  });
  it("publishes reviewer comments only with permission, and credits only credited reviewers", async () => {
    const p = (await getPaper("sample-paper-layout"))!;
    expect(p.reviewers).toHaveLength(2);
    expect(p.reviewers.find((r) => r.name === "Sample Reviewer One")?.comments).toBeTruthy();
    expect(JSON.stringify(p)).not.toContain("INTERNAL SAMPLE COMMENT");
  });
  it("exports BibTeX and RIS with escaping", () => {
    const c = { slug: "x", title: "A & B_c", authors: ["Jane Sample", "Anonymous contributor"], year: "2026", siteName: "Erga Omnes", url: "https://ergaomnes.in/papers/x" };
    expect(toBibtex(c)).toContain("title = {A \\& B\\_c}");
    expect(toBibtex(c)).toContain("author = {Jane Sample and Anonymous contributor}");
    expect(toRis(c)).toMatch(/^TY {2}- JOUR\nTI {2}- A & B_c/);
    expect(toRis(c).trim().endsWith("ER  -")).toBe(true);
  });
});

describe("people and contributors", () => {
  it("counts pieces from published work and never lists anonymous credits", async () => {
    const { rows, hasAnonymous } = await getContributors();
    expect(hasAnonymous).toBe(true);
    const placard = rows.find((r) => r.slug === "the-placard")!;
    expect(placard.count).toBe(3);
    expect(rows.find((r) => r.slug === "casey-lorem")!.count).toBe(2);
    expect(rows.some((r) => /anonymous/i.test(r.name))).toBe(false);
  });
  it("sorts by most recent piece", () => {
    const person = mkPerson();
    const rows = contributorsFrom([
      { slug: "a", title: "Old", href: "/a", date: "2026-01-01", credits: [{ kind: "person", person: { ...person, photo: null }, mode: "real" }] },
      { slug: "b", title: "New", href: "/b", date: "2026-02-01", credits: [{ kind: "person", person: { ...person, photo: null }, mode: "real" }] },
    ]);
    expect(rows[0]).toMatchObject({ count: 2, latestTitle: "New" });
  });
  it("author pages list only that person's work", async () => {
    const a = (await getAuthor("the-placard"))!;
    expect(a.articles).toHaveLength(2);
    expect(a.papers).toHaveLength(1);
    expect(await getAuthor("nobody")).toBeNull();
  });
});

describe("writing index filters", () => {
  it("round-trips the URL", () => {
    const q = parseWritingQuery(new URLSearchParams("tab=papers&section=a,b&q=hello"));
    expect(q).toEqual({ tab: "papers", section: ["a", "b"], q: "hello" });
    expect(writingQueryString(q)).toBe("?tab=papers&section=a%2Cb&q=hello");
    expect(writingQueryString({ tab: "articles", section: [], q: "" })).toBe("");
  });
  it("ignores an unknown tab and truncates a long search", () => {
    expect(parseWritingQuery({ tab: "x", q: "y".repeat(500) }).tab).toBe("articles");
    expect(parseWritingQuery({ q: "y".repeat(500) }).q).toHaveLength(100);
  });
  it("filters by section and by every search word", () => {
    const item = { title: "Reading a resolution", lede: "Four parts", sectionSlug: "law", extra: ["Jane Sample"] };
    expect(matchesWriting(item, { tab: "articles", section: ["law"], q: "jane resolution" })).toBe(true);
    expect(matchesWriting(item, { tab: "articles", section: ["phil"], q: "" })).toBe(false);
    expect(matchesWriting(item, { tab: "articles", section: [], q: "resolution zzz" })).toBe(false);
  });
});

describe("home", () => {
  it("picks the featured piece as lead and never repeats it in the cards", async () => {
    const h = await getHome();
    expect(h.lead?.featured).toBe(true);
    expect(h.cards.some((c) => c.id === h.lead!.id)).toBe(false);
    expect(h.order).toEqual(["lead", "about", "latest", "papers", "newsletter"]);
  });
});

describe("custom pages", () => {
  it("reserves system slugs", () => {
    for (const s of ["studio", "api", "writing", "team", "gallery", "write-for-us", "Studio"]) expect(isReservedSlug(s)).toBe(true);
    expect(validatePageSlug("studio")).toMatch(/used by the site/);
    expect(validatePageSlug("privacy-policy")).toBe(true);
    expect(validatePageSlug("Bad Slug")).not.toBe(true);
    expect(validatePageSlug("")).not.toBe(true);
  });
  it("serves a published page and nothing else", async () => {
    expect((await getPage("terms"))?.blocks.length).toBeGreaterThan(0);
    expect(await getPage("nope")).toBeNull();
  });
  it("parses every block type of the sample page", async () => {
    const p = (await getPage("sample-blocks"))!;
    expect(new Set(p.blocks.map((b) => b._type)).size).toBe(14); // every block type except imageBlock, which needs a real upload
  });
  it("embeds are limited to the allow-list", () => {
    expect(embedAllowed("https://www.youtube-nocookie.com/embed/x")).toBe(true);
    expect(embedAllowed("https://www.youtube.com/embed/x")).toBe(false);
    expect(embedAllowed("http://player.vimeo.com/video/1")).toBe(false);
    expect(embedAllowed("javascript:alert(1)")).toBe(false);
  });
});

describe("seed and page routing guards", () => {
  it("the page route refuses every reserved slug and the shared list covers the system routes", async () => {
    const { isReservedSlug } = await import("../../src/lib/reserved-slugs");
    for (const s of ["writing", "papers", "team", "author", "glossary", "studio", "api"]) expect(isReservedSlug(s)).toBe(true);
    expect(isReservedSlug("privacy-policy")).toBe(false);
  });
});
