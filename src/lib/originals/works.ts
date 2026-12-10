import { cache } from "react";
import { getArticle, getArticles, getPaper, getPapers } from "../content/repo";
import { getCreativeWork, getOriginalsCreativeList } from "../content/works";
import type { ImageDTO } from "../content/types";
import { getMedium, MEDIUMS, originalsPath, resolveMedium, type MediumSlug } from "./mediums";

/** One shape for every Originals work, whichever document type it comes from. Cards and indexes use only this. */
export type OriginalCard = {
  id: string; kind: "article" | "paper" | "creative"; slug: string; medium: MediumSlug; title: string;
  standfirst?: string; cover: ImageDTO | null; publishedAt: string;
  /** Canonical URL under /originals. */
  href: string; legacyHref: string;
  minutes?: number; durationSeconds?: number; imageCount?: number; place?: string; year?: number;
  dimensions?: string; discipline?: string; captioned?: boolean;
};

/** Newest first. Pure, so it is unit tested. */
export function sortNewest<T extends { publishedAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function countByMedium(items: { medium: MediumSlug }[]) {
  return MEDIUMS.map((m) => ({ ...m, count: items.filter((i) => i.medium === m.slug).length })).filter((m) => m.count > 0);
}

export const getOriginals = cache(async (): Promise<OriginalCard[]> => {
  const [articles, papers, creative] = await Promise.all([getArticles(), getPapers(), getOriginalsCreativeList()]);
  const out: OriginalCard[] = [];
  for (const a of articles) {
    if (a.branch !== "originals") continue;
    const medium = resolveMedium(a.medium?.slug, "article");
    out.push({ id: a.id, kind: "article", slug: a.slug, medium, title: a.title, standfirst: a.lede, cover: a.hero, publishedAt: a.publishedAt,
      href: originalsPath(medium, a.slug), legacyHref: a.href, minutes: a.minutes, discipline: a.section?.name });
  }
  for (const p of papers) {
    if (p.branch !== "originals" || !p.published) continue;
    const medium = resolveMedium(p.medium?.slug, "paper");
    out.push({ id: p.id, kind: "paper", slug: p.slug, medium, title: p.title, standfirst: p.abstract, cover: null, publishedAt: p.publishedAt ?? "",
      href: originalsPath(medium, p.slug), legacyHref: p.href, minutes: p.words ? Math.max(1, Math.round(p.words / 220)) : undefined, discipline: p.section?.name });
  }
  for (const w of creative) {
    if (w.branch !== "originals") continue;
    const medium = resolveMedium(w.medium?.slug, w.format);
    out.push({ id: w.id, kind: "creative", slug: w.slug, medium, title: w.title, standfirst: w.description, cover: w.cover, publishedAt: w.publishedAt,
      href: originalsPath(medium, w.slug), legacyHref: w.href, durationSeconds: w.duration, imageCount: w.imageCount || undefined, place: w.place,
      year: w.year, dimensions: w.dimensions, discipline: w.section?.name, captioned: w.hasVideo ? w.captioned : undefined });
  }
  return sortNewest(out);
});

export type OriginalDetail =
  | { kind: "article"; medium: MediumSlug; data: NonNullable<Awaited<ReturnType<typeof getArticle>>> }
  | { kind: "paper"; medium: MediumSlug; data: NonNullable<Awaited<ReturnType<typeof getPaper>>> }
  | { kind: "creative"; medium: MediumSlug; data: NonNullable<Awaited<ReturnType<typeof getCreativeWork>>> };

/**
 * Loads one work by slug. Uses the (cached) list to learn its type, then one detail query.
 * A slug that only exists in slug history is still found, and the caller redirects to the canonical address.
 */
export const getOriginalDetail = cache(async (slug: string): Promise<OriginalDetail | null> => {
  const known = (await getOriginals()).find((w) => w.slug === slug);
  const tries = known ? [known.kind] : (["creative", "article", "paper"] as const);
  for (const kind of tries) {
    if (kind === "creative") { const data = await getCreativeWork(slug); if (data?.branch === "originals") return { kind, medium: resolveMedium(data.medium?.slug, data.format), data }; }
    if (kind === "article") { const data = await getArticle(slug); if (data?.branch === "originals") return { kind, medium: resolveMedium(data.medium?.slug, "article"), data }; }
    if (kind === "paper") { const data = await getPaper(slug); if (data?.branch === "originals") return { kind, medium: resolveMedium(data.medium?.slug, "paper"), data }; }
  }
  return null;
});

export const detailSlug = (d: OriginalDetail) => (d.kind === "article" ? d.data.canonicalSlug : d.data.slug);
export const mediumLabel = (slug: MediumSlug) => getMedium(slug)?.label ?? slug;

export function formatRuntime(seconds?: number) {
  if (!seconds || seconds <= 0) return undefined;
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = Math.floor(seconds % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
