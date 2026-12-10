/**
 * Sample source: answers each named query from the fake fixtures, in the same raw shape the GROQ
 * projections return. It mirrors the access rules too: anonymous bylines are never dereferenced,
 * and name, bio and photo are shown only with consent. Development only (see source.ts).
 */
import { SAMPLE_DOCS, type Doc } from "./fixtures";
import type { QueryName } from "./queries";
import { devClaimedTopicIds } from "../pitch/dev-state";
import { resolveBranch } from "./branch";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const DOCS = SAMPLE_DOCS as Any[];
const byId = new Map<string, Any>(DOCS.map((d) => [d._id, d]));
const ofType = (t: string) => DOCS.filter((d) => d._type === t);
const get = (r: Any | undefined | null) => (r?._ref ? byId.get(r._ref) : undefined);

const imageOut = (img: Any | undefined) =>
  img?.sampleUrl ? { url: img.sampleUrl, w: 240, h: 140, alt: img.alt, credit: img.credit, treatment: img.treatment ?? "mono" } : null;

const sectionOut = (r: Any | undefined) => {
  const s = get(r);
  return s ? { _id: s._id, name: s.name, slug: s.slug.current, description: s.description } : null;
};

function personOut(r: Any | undefined) {
  const p = get(r);
  if (!p) return null;
  return {
    _id: p._id, displayName: p.displayName, kind: p.kind, slug: p.slug?.current, role: p.role, tier: p.tier, sortOrder: p.sortOrder,
    nameConsent: p.consent?.name === true,
    bio: p.consent?.bio === true ? p.bio : null,
    photo: p.consent?.photo === true ? imageOut(p.photo) : null,
    section: get(p.section)?.name ?? null,
    links: p.links ?? [],
  };
}

const bylinesOut = (arr: Any[] | undefined) =>
  (arr ?? []).map((b) => ({ creditMode: b.creditMode, role: b.role, person: b.creditMode !== "anonymous" ? personOut(b.person) : null }));

const ptChars = (body: Any[] | undefined) => (body ?? []).reduce((n, b) => n + (b._type === "block" ? b.children.map((c: Any) => c.text).join("").length : 0), 0);

const ptOut = (body: Any[] | undefined) =>
  body?.map((b) =>
    b._type === "block"
      ? { ...b, markDefs: (b.markDefs ?? []).map((m: Any) => ({ _key: m._key, _type: m._type, ref: m.term?._ref ?? m.citation?._ref, href: m.href })) }
      : b,
  );

const livePublished = (d: Any) => d.status === "published" && d.publishedAt && new Date(d.publishedAt) <= new Date();
const matchSlug = (d: Any, slug: string) => d.slug?.current === slug || (d.slugHistory ?? []).includes(slug);
const sampleBranch = (d: Any) => resolveBranch(d.branchOverride, d.principalAuthor?._ref ?? d.bylines?.[0]?.person?._ref);

function articleList(d: Any) {
  return {
    _id: d._id, slug: d.slug.current, title: d.title, label: d.label, lede: d.lede, publishedAt: d.publishedAt, updatedAt: d.updatedAt, featured: d.featured ?? false,
    branch: sampleBranch(d),
    bodyChars: ptChars(d.body), section: sectionOut(d.section), hero: imageOut(d.heroImage), bylines: bylinesOut(d.bylines),
  };
}

function reviewersOf(paperId: string) {
  return ofType("review").filter((r) => r.paper._ref === paperId && r.creditReviewer === true && r.status === "submitted");
}

function paperList(d: Any) {
  const published = d.status === "published";
  return {
    _id: d._id, slug: d.slug.current, title: d.title, abstract: d.abstract, keywords: d.keywords, publishedAt: d.publishedAt, submittedAt: d.submittedAt, published,
    branch: sampleBranch(d),
    section: sectionOut(d.section), bylines: bylinesOut(d.bylines), trail: d.statusTrail ?? [], versions: d.versions ?? [],
    reviewerCount: reviewersOf(d._id).length, pdfUrl: null, licence: d.licence, doi: d.doi, bodyChars: published ? ptChars(d.body) : null,
  };
}

const pageBlock = (b: Any) => ({
  _key: b._key, _type: b._type, eyebrow: b.eyebrow, heading: b.heading, lede: b.lede, text: b.text, kind: b.kind, date: b.date, label: b.label, href: b.href,
  caption: b.caption, mode: b.mode, count: b.count, tiers: b.tiers, embedUrl: b.embedUrl, embedTitle: b.embedTitle, quote: b.quote, highlight: b.highlight,
  attribution: b.attribution, alt: b.alt, credit: b.credit, treatment: b.treatment, header: b.header,
  sectionSlug: get(b.section)?.slug.current, manualIds: (b.manual ?? []).map((m: Any) => m._ref),
  imageUrl: undefined, body: ptOut(b.body), left: ptOut(b.left), right: ptOut(b.right),
  items: b.items?.map((i: Any) => ({ _key: i._key, question: i.question, answer: ptOut(i.answer) })), rows: b.rows,
});

export function sampleQuery(name: QueryName, params: Record<string, unknown> = {}): unknown {
  switch (name) {
    case "sections":
      return ofType("section").sort((a, b) => a.order - b.order).map((s) => sectionOut({ _ref: s._id }));
    case "people":
      return ofType("person").filter((p) => p.active !== false && p.consent?.name === true).sort((a, b) => a.sortOrder - b.sortOrder).map((p) => personOut({ _ref: p._id }));
    case "articleList":
      return ofType("article").filter(livePublished).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1)).map(articleList);
    case "articleBySlug": {
      const d = ofType("article").filter(livePublished).find((a) => matchSlug(a, String(params.slug)));
      if (!d) return null;
      return {
        ...articleList(d), body: ptOut(d.body), disclosure: d.disclosure, nothingToDisclose: d.nothingToDisclose,
        citationRefs: (d.citations ?? []).map((c: Any) => c._ref), relatedIds: (d.related ?? []).map((c: Any) => c._ref),
        factCheckedAt: d.checklist?.factCheckedAt, secondReader: get(d.checklist?.secondReader)?.consent?.name === true ? get(d.checklist.secondReader)!.displayName : null,
      };
    }
    case "paperList":
      return ofType("paper").filter((p) => p.status === "published" || p.publicPipeline === true).map(paperList);
    case "paperBySlug": {
      const d = ofType("paper").find((p) => (p.status === "published" || p.publicPipeline === true) && matchSlug(p, String(params.slug)));
      if (!d) return null;
      const published = d.status === "published";
      return {
        ...paperList(d),
        reviewers: reviewersOf(d._id).map((r) => ({ name: get(r.reviewerPerson)?.displayName ?? r.reviewerName, comments: r.publishComments === true ? r.comments : null })),
        body: published ? ptOut(d.body) : null, citationRefs: published ? (d.citations ?? []).map((c: Any) => c._ref) : null,
      };
    }
    case "glossary":
      return ofType("glossaryTerm").sort((a, b) => a.term.localeCompare(b.term)).map((g) => ({ _id: g._id, term: g.term, slug: g.slug.current, definition: g.definition, source: g.source }));
    case "citationsByIds":
      return ofType("citation").filter((c) => ((params.ids as string[]) ?? []).includes(c._id)).map((c) => ({
        _id: c._id, type: c.type, source: c.source, pinpoint: c.pinpoint, url: c.url, archivedUrl: c.archivedUrl, accessDate: c.accessDate, notAvailableOnline: c.notAvailableOnline,
      }));
    case "noticesFor":
      return ofType("notice").filter((n) => n.target._ref === params.id).sort((a, b) => (a.date < b.date ? 1 : -1)).map((n) => ({ _id: n._id, kind: n.kind, date: n.date, text: n.text, showAtTop: n.showAtTop }));
    case "pageBySlug": {
      const d = ofType("page").find((p) => p.status === "published" && matchSlug(p, String(params.slug)));
      if (!d) return null;
      return { _id: d._id, title: d.title, slug: d.slug.current, themeOverride: d.themeOverride, lastUpdatedDate: d.lastUpdatedDate, seoTitle: d.seo?.title, seoDescription: d.seo?.description, blocks: (d.blocks ?? []).map(pageBlock) };
    }
    case "pageSlugs":
      return ofType("page").filter((p) => p.status === "published").map((p) => p.slug.current);
    case "galleryStrip":
      return ofType("galleryItem").filter((g) => g.status === "published" && g.takedownHold !== true).slice(0, Number(params.limit ?? 4)).map((g) => ({ _id: g._id, title: g.title, credit: g.credit, caption: g.caption, image: imageOut(g.file) }));
    case "galleryAll":
      return ofType("galleryItem")
        .filter((g) => g.status === "published" && g.takedownHold !== true && g.consent?.atRiskReviewed === true && g.secondReader && g.verificationNote && g.licence)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .map((g) => ({ _id: g._id, title: g.title, form: g.form, credit: g.credit, place: g.place, date: g.date, caption: g.caption, licence: g.licence, image: imageOut(g.file), relatedTitle: null, relatedSlug: null }));
    case "wantedTopics":
      return ofType("wantedTopic")
        .filter((t) => t.active !== false && !devClaimedTopicIds().has(t._id))
        .map((t) => ({ _id: t._id, title: t.title, section: get(t.section)?.name ?? null, length: t.length, deadline: t.deadline }));
    case "homeConfig":
      return null;
  }
}

export type { Doc };
