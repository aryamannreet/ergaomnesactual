import { isReservedSlug } from "../reserved-slugs";
import { INSTRUMENTS } from "../institution/registry";
import { absoluteUrl } from "../site-url";

/**
 * Sitemap entries. Pure: the caller passes already-public data.
 * Listed: fixed public pages, published articles and papers, author pages of consenting profiles, published custom pages.
 * Never listed: /studio, /api, /pitch, /preview, /kitchen-sink, anything for anonymous contributors.
 */
export type SitemapEntry = { url: string; lastModified?: Date; changeFrequency?: "daily" | "weekly" | "monthly" | "yearly"; priority?: number };

export const STATIC_PUBLIC_PATHS = ["/", "/writing", "/team", "/gallery", "/write-for-us", "/contact", "/newsletter", "/glossary", "/about", "/institution", "/institution/founding", "/institution/publishing", "/institution/legal", ...INSTRUMENTS.map((d) => `/institution/${d.slug}`)] as const;

type Dated = { slug: string; date?: string | null };
export type SitemapInput = {
  articles: Dated[];
  papers: Dated[];
  authors: string[];
  pages: Dated[];
  now?: Date;
};

const when = (s?: string | null) => { if (!s) return undefined; const d = new Date(s); return Number.isNaN(d.getTime()) ? undefined : d; };
const newest = (dates: (Date | undefined)[]) => dates.filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0];

export function buildSitemap({ articles, papers, authors, pages }: SitemapInput): SitemapEntry[] {
  const latestPiece = newest([...articles, ...papers].map((x) => when(x.date)));
  const out: SitemapEntry[] = STATIC_PUBLIC_PATHS.map((p) => ({
    url: absoluteUrl(p),
    changeFrequency: p === "/" || p === "/writing" ? "daily" : "monthly",
    priority: p === "/" ? 1 : p === "/writing" ? 0.9 : 0.5,
    ...(p === "/" || p === "/writing" ? { lastModified: latestPiece } : {}),
  }));
  for (const a of articles) out.push({ url: absoluteUrl(`/writing/${a.slug}`), lastModified: when(a.date), changeFrequency: "monthly", priority: 0.8 });
  for (const p of papers) out.push({ url: absoluteUrl(`/papers/${p.slug}`), lastModified: when(p.date), changeFrequency: "yearly", priority: 0.7 });
  for (const s of authors) out.push({ url: absoluteUrl(`/author/${s}`), changeFrequency: "monthly", priority: 0.4 });
  for (const p of pages) if (!isReservedSlug(p.slug)) out.push({ url: absoluteUrl(`/${p.slug}`), lastModified: when(p.date), changeFrequency: "yearly", priority: 0.3 });
  // De-duplicate by URL, keeping the first.
  const seen = new Set<string>();
  return out.filter((e) => (seen.has(e.url) ? false : (seen.add(e.url), true)));
}
