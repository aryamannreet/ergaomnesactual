import { cache } from "react";
import type { Branch } from "./branch";
import { ARTICLE_PREVIEW, PAPER_PREVIEW } from "./queries";
import type { PreviewScope } from "../sanity/preview";
import { z } from "zod";
import { runQuery } from "./source";
import {
  articleFullRaw, articleListRaw, galleryFullRaw, wantedTopicRaw, blockRaw, citationRaw, galleryItemRaw, glossaryRaw, noticeRaw, pageRaw, paperFullRaw, paperListRaw, parseBody, personRaw, sectionRaw,
  type GalleryFullDTO, type WantedTopicDTO, type BlockRaw, type CitationDTO, type GalleryItemDTO, type GlossaryTerm, type ImageDTO, type Label, type NoticeDTO, type PersonDTO, type PortableBody, type SectionDTO, type mediumRaw, type creativeCreditsRaw,
} from "./types";
import { analyse, contributorsFrom, readingMinutes, relatedFor, termCount, wordsFromChars, type Analysis, type ContributorRow, type PieceRef } from "./logic";
import { personFromRaw, resolveBylines, type Credit } from "../seo/credit";

/** Parse an unknown array, silently dropping items that do not fit the schema. */
function list<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.output<S>[] {
  if (!Array.isArray(raw)) return [];
  const out: z.output<S>[] = [];
  for (const item of raw) {
    const r = schema.safeParse(item);
    if (r.success) out.push(r.data);
  }
  return out;
}

/* ---------- Sections, people, glossary ---------- */
export const getSections = cache(async (): Promise<SectionDTO[]> => list(sectionRaw, await runQuery("sections")));

export const getPeople = cache(async (): Promise<PersonDTO[]> =>
  list(personRaw, await runQuery("people")).map((p) => personFromRaw(p)!).filter((p) => p.nameConsent));

export const getGlossary = cache(async (): Promise<GlossaryTerm[]> => list(glossaryRaw, await runQuery("glossary")));

/* ---------- Articles ---------- */
export type ArticleItem = {
  branch: Branch;
  medium: z.output<typeof mediumRaw>;
  creativeCredits: z.output<typeof creativeCreditsRaw>;
  id: string; slug: string; href: string; title: string; label: Label; lede?: string;
  publishedAt: string; updatedAt?: string; minutes: number; featured: boolean;
  section: SectionDTO | null; hero: ImageDTO | null; credits: Credit[];
};

const toItem = (r: z.output<typeof articleListRaw>): ArticleItem => ({
  branch: r.branch, medium: r.medium, creativeCredits: r.creativeCredits,
  id: r._id, slug: r.slug, href: `/writing/${r.slug}`, title: r.title, label: r.label, lede: r.lede,
  publishedAt: r.publishedAt, updatedAt: r.updatedAt, minutes: readingMinutes(r.bodyChars), featured: r.featured,
  section: r.section, hero: (r.hero as ImageDTO | null | undefined) ?? null, credits: resolveBylines(r.bylines),
});

export const getArticles = cache(async (): Promise<ArticleItem[]> => list(articleListRaw, await runQuery("articleList")).map(toItem));

export type ArticleView = ArticleItem & {
  body: PortableBody;
  disclosure?: string; nothingToDisclose: boolean;
  analysis: Analysis;
  citations: CitationDTO[];
  terms: GlossaryTerm[];
  notices: NoticeDTO[];
  related: ArticleItem[];
  factCheckedAt?: string; secondReader?: string; termCount: number;
  /** The address the record is stored under; differs from the requested slug when an old address was used. */
  canonicalSlug: string;
};

async function loadRecord(body: PortableBody, citationRefs: string[]) {
  const [glossary, citations] = await Promise.all([getGlossary(), (async () => {
    const ids = new Set<string>(citationRefs);
    for (const n of body) if (n._type === "block") for (const d of n.markDefs) if (d._type === "citationRef" && d.ref) ids.add(d.ref);
    return ids.size ? list(citationRaw, await runQuery("citationsByIds", { ids: [...ids] })) : [];
  })()]);
  return { glossary, citations };
}

export const getNotices = cache(async (id: string): Promise<NoticeDTO[]> => list(noticeRaw, await runQuery("noticesFor", { id })));

export const getArticle = cache(async (slug: string, preview?: PreviewScope): Promise<ArticleView | null> => {
  const parsed = articleFullRaw.safeParse(preview?.type === "article" ? await preview.fetch(ARTICLE_PREVIEW) : await runQuery("articleBySlug", { slug }));
  if (!parsed.success) return null;
  const r = parsed.data;
  const body = parseBody(r.body);
  const [{ glossary, citations }, notices, all] = await Promise.all([loadRecord(body, r.citationRefs), getNotices(r._id), getArticles()]);
  const analysis = analyse(body, citations, glossary, r.citationRefs);
  const item = toItem(r);
  return {
    ...item, body, analysis, citations: analysis.orderedCitations,
    terms: [...analysis.termLetter.keys()].map((id) => analysis.terms.get(id)!),
    notices, related: relatedFor(item, all.filter((other) => other.branch === item.branch || r.relatedIds.includes(other.id)), r.relatedIds), termCount: termCount(body),
    disclosure: r.disclosure, nothingToDisclose: r.nothingToDisclose, factCheckedAt: r.factCheckedAt, secondReader: r.secondReader,
    canonicalSlug: r.slug,
  };
});

/* ---------- Papers ---------- */
export type PaperItem = {
  branch: Branch;
  medium: z.output<typeof mediumRaw>;
  creativeCredits: z.output<typeof creativeCreditsRaw>;
  id: string; slug: string; href: string; title: string; abstract: string; keywords: string[];
  number: number; published: boolean; publishedAt?: string; submittedAt?: string;
  section: SectionDTO | null; credits: Credit[];
  currentStep: string; trail: { step: string; date?: string; note?: string }[];
  versionNumber: number; words: number | null; reviewerCount: number; pdfUrl?: string; licence?: string; doi?: string;
  versions: { number: number; date?: string; changeNote?: string }[];
};

const toPaper = (r: z.output<typeof paperListRaw>, number: number): PaperItem => {
  const trail = [...r.trail].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const versions = [...r.versions].sort((a, b) => b.number - a.number);
  return {
    branch: r.branch, medium: r.medium, creativeCredits: r.creativeCredits,
    id: r._id, slug: r.slug, href: `/papers/${r.slug}`, title: r.title, abstract: r.abstract, keywords: r.keywords, number,
    published: r.published, publishedAt: r.publishedAt, submittedAt: r.submittedAt, section: r.section, credits: resolveBylines(r.bylines),
    currentStep: r.published ? "published" : (trail.at(-1)?.step ?? "submitted"), trail, versions, versionNumber: versions[0]?.number ?? 1,
    words: r.bodyChars ? wordsFromChars(r.bodyChars) : null, reviewerCount: r.reviewerCount, pdfUrl: r.pdfUrl, licence: r.licence, doi: r.doi,
  };
};

/** Newest first. The paper number is its position in submission order, computed. */
export const getPapers = cache(async (): Promise<PaperItem[]> => {
  const raws = list(paperListRaw, await runQuery("paperList"));
  return raws.map((r, i) => toPaper(r, i + 1)).reverse();
});

export type PaperView = PaperItem & {
  body: PortableBody; analysis: Analysis; citations: CitationDTO[]; terms: GlossaryTerm[]; notices: NoticeDTO[];
  reviewers: { name: string; comments?: string }[]; canonicalSlug: string;
};

export const getPaper = cache(async (slug: string, preview?: PreviewScope): Promise<PaperView | null> => {
  const parsed = paperFullRaw.safeParse(preview?.type === "paper" ? await preview.fetch(PAPER_PREVIEW) : await runQuery("paperBySlug", { slug }));
  if (!parsed.success) return null;
  const r = parsed.data;
  const all = await getPapers();
  const existing = all.find((p) => p.id === r._id);
  const base = preview ? toPaper(r, existing?.number ?? all.length + 1) : existing ?? toPaper(r, all.length + 1);
  const body = parseBody(r.body);
  const [{ glossary, citations }, notices] = await Promise.all([loadRecord(body, r.citationRefs), getNotices(r._id)]);
  const analysis = analyse(body, citations, glossary, r.citationRefs);
  const reviewers = list(z.object({ name: z.string().min(1), comments: z.string().nullish() }), r.reviewers).map((x) => ({ name: x.name, comments: x.comments ?? undefined }));
  return {
    ...base, body, analysis, citations: analysis.orderedCitations, terms: [...analysis.termLetter.keys()].map((id) => analysis.terms.get(id)!),
    notices, reviewers, canonicalSlug: r.slug,
  };
});

/* ---------- People, contributors, authors ---------- */
export const getContributors = cache(async (branch?: Branch): Promise<{ rows: ContributorRow[]; hasAnonymous: boolean }> => {
  const [articles, papers] = await Promise.all([getArticles(), getPapers()]);
  const pieces: PieceRef[] = [
    ...articles.filter((a) => !branch || a.branch === branch).map((a) => ({ slug: a.slug, title: a.title, href: a.href, date: a.publishedAt, credits: a.credits })),
    ...papers.filter((p) => p.published && (!branch || p.branch === branch)).map((p) => ({ slug: p.slug, title: p.title, href: p.href, date: p.publishedAt ?? "", credits: p.credits })),
  ];
  const hasAnonymous = pieces.some((p) => p.credits.some((c) => c.kind === "anonymous"));
  return { rows: contributorsFrom(pieces), hasAnonymous };
});

export const getAuthor = cache(async (slug: string) => {
  const [people, articles, papers] = await Promise.all([getPeople(), getArticles(), getPapers()]);
  const person = people.find((p) => p.slug === slug);
  if (!person) return null;
  const mine = <T extends { credits: Credit[] }>(x: T) => x.credits.some((c) => c.kind === "person" && c.person.slug === slug);
  return { person, articles: articles.filter(mine), papers: papers.filter((p) => p.published && mine(p)) };
});

/* ---------- Pages ---------- */
export type PageView = { id: string; title: string; slug: string; themeOverride: "none" | "concrete" | "night"; lastUpdatedDate?: string; seoTitle?: string; seoDescription?: string; blocks: BlockRaw[]; canonicalSlug: string };

export const getPage = cache(async (slug: string): Promise<PageView | null> => {
  const parsed = pageRaw.safeParse(await runQuery("pageBySlug", { slug }));
  if (!parsed.success) return null;
  const r = parsed.data;
  return { id: r._id, title: r.title, slug: r.slug, canonicalSlug: r.slug, themeOverride: r.themeOverride, lastUpdatedDate: r.lastUpdatedDate, seoTitle: r.seoTitle, seoDescription: r.seoDescription, blocks: list(blockRaw, r.blocks) };
});

export const getPageSlugs = cache(async (): Promise<string[]> => list(z.string(), await runQuery("pageSlugs")));

/* ---------- Gallery strip ---------- */
export const getGalleryStrip = cache(async (limit: number): Promise<GalleryItemDTO[]> => list(galleryItemRaw, await runQuery("galleryStrip", { limit })));

export const getGalleryAll = cache(async (): Promise<GalleryFullDTO[]> => list(galleryFullRaw, await runQuery("galleryAll")));

/** Open requests only: inactive and currently claimed topics are filtered out by the query. */
export const getWantedTopics = cache(async (): Promise<WantedTopicDTO[]> => list(wantedTopicRaw, await runQuery("wantedTopics")));

/* ---------- Home ---------- */
const homeRaw = z.object({
  leadId: z.string().nullish(),
  featuredIds: z.array(z.string()).nullish().transform((v) => v ?? []),
  sections: z.array(z.string()).nullish().transform((v) => v ?? []),
});
export const HOME_SECTIONS = ["lead", "about", "latest", "papers", "newsletter"] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];

export const getHome = cache(async () => {
  const cfg = homeRaw.safeParse((await runQuery("homeConfig")) ?? {});
  const c = cfg.success ? cfg.data : { leadId: null, featuredIds: [], sections: [] };
  const [articles, papers] = await Promise.all([getArticles(), getPapers()]);
  const lead = articles.find((a) => a.id === c.leadId) ?? articles.find((a) => a.featured) ?? articles[0] ?? null;
  const pinned = c.featuredIds.map((id) => articles.find((a) => a.id === id)).filter((a): a is ArticleItem => !!a && a.id !== lead?.id);
  const rest = articles.filter((a) => a.id !== lead?.id && !pinned.some((p) => p.id === a.id));
  const cards = [...pinned, ...rest].slice(0, 6);
  const order = c.sections.filter((s): s is HomeSection => (HOME_SECTIONS as readonly string[]).includes(s));
  return { lead, cards, papers: papers.filter((p) => p.published).slice(0, 3), order: order.length ? order : [...HOME_SECTIONS] };
});
