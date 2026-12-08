import type { MetadataRoute } from "next";
import { getArticles, getPageSlugs, getPapers } from "../lib/content/repo";
import { buildSitemap } from "../lib/seo/sitemap";

/** Regenerated at most hourly; the Sanity webhook revalidates the underlying tags sooner. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, allPapers, pageSlugs] = await Promise.all([getArticles(), getPapers(), getPageSlugs()]);
  const papers = allPapers.filter((p) => p.published);
  // Author pages only for named (real or pen) credits on published pieces. Anonymous credits have no page.
  const authors = new Set<string>();
  for (const piece of [...articles, ...papers]) {
    for (const c of piece.credits) if (c.kind === "person" && c.person.slug) authors.add(c.person.slug);
  }
  return buildSitemap({
    articles: articles.map((a) => ({ slug: a.slug, date: a.updatedAt ?? a.publishedAt })),
    papers: papers.map((p) => ({ slug: p.slug, date: p.publishedAt })),
    authors: [...authors],
    // Custom pages have no reliable modified date in the public query, so none is claimed.
    pages: pageSlugs.map((slug) => ({ slug })),
  });
}
