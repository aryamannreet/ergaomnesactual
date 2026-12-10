import type { MetadataRoute } from "next";
import { getArticles, getPageSlugs, getPapers } from "../lib/content/repo";
import { getCollections, getCreativeWorks } from "../lib/content/works";
import { getOriginals } from "../lib/originals/works";
import { MEDIUMS } from "../lib/originals/mediums";
import { buildSitemap } from "../lib/seo/sitemap";

/** Regenerated at most hourly; the Sanity webhook revalidates the underlying tags sooner. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, allPapers, pageSlugs, works, collections, originals] = await Promise.all([getArticles(), getPapers(), getPageSlugs(), getCreativeWorks(), getCollections(), getOriginals()]);
  const originalMediums = MEDIUMS.filter((m) => originals.some((w) => w.medium === m.slug));
  const papers = allPapers.filter((p) => p.published);
  // Author pages only for named (real or pen) credits on published pieces. Anonymous credits have no page.
  const authors = new Set<string>();
  for (const piece of [...articles, ...papers, ...works]) {
    for (const c of piece.credits) if (c.kind === "person" && c.person.slug) authors.add(c.person.slug);
  }
  return buildSitemap({
    articles: articles.filter((a) => a.branch !== "originals").map((a) => ({ slug: a.slug, date: a.updatedAt ?? a.publishedAt })),
    papers: papers.filter((p) => p.branch !== "originals").map((p) => ({ slug: p.slug, date: p.publishedAt })),
    authors: [...authors],
    // Custom pages have no reliable modified date in the public query, so none is claimed.
    pages: pageSlugs.map((slug) => ({ slug })),
    additional: [...originalMediums.map((m) => ({ path: `/originals/${m.slug}` })), ...originals.map((w) => ({ path: w.href, date: w.publishedAt })), ...works.filter((work) => work.branch !== "originals").map((work) => ({ path: work.href, date: work.publishedAt })), ...collections.map((collection) => ({ path: `/collections/${collection.slug}`, date: collection.releaseDate }))],
  });
}
