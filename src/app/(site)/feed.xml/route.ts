import { getArticles } from "../../../lib/content/repo";
import { buildRss } from "../../../lib/seo/feed";
import { creditNames } from "../../../lib/seo/credit";
import { getSettings } from "../../../lib/settings/settings";
import { absoluteUrl } from "../../../lib/site-url";
import { getText } from "../../../lib/text/site-text";
import { BRANCH_LABEL } from "../../../lib/content/branch";

/** Articles only. Papers, pitches, people and gallery items are never in the feed. */
export const revalidate = 3600;

export async function GET() {
  const [articles, settings, t] = await Promise.all([getArticles(), getSettings(), getText()]);
  const xml = buildRss({
    title: settings.siteName,
    description: settings.tagline || settings.siteName,
    siteUrl: absoluteUrl("/"),
    feedUrl: absoluteUrl("/feed.xml"),
    items: articles.slice(0, 30).map((a) => ({
      title: a.title,
      url: absoluteUrl(a.href),
      date: a.publishedAt,
      summary: a.lede,
      section: a.section?.name,
      branch: BRANCH_LABEL[a.branch],
      creators: creditNames(a.credits, t("credit.anonymous")),
    })),
  });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
