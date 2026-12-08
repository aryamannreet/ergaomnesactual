import { getArticle, getArticles } from "../../../../../lib/content/repo";
import { creditLine, formatDate } from "../../../../../lib/format";
import { renderOg, SHARE_CACHE } from "../../../../../lib/seo/og";
import { getSettings } from "../../../../../lib/settings/settings";
import { getText } from "../../../../../lib/text/site-text";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

/**
 * Share card for a published article. Stable address: /writing/<slug>/og
 * Title, label and byline only. Anonymous pieces show the anonymous label, never a name.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [a, s, t] = await Promise.all([getArticle(slug), getSettings(), getText()]);
  if (!a) return new Response("Not found", { status: 404 });
  return renderOg({
    siteName: s.siteName,
    title: a.title,
    kicker: t(`tag.${a.label}` as "tag.analysis"),
    byline: creditLine(a.credits, t("credit.anonymous")),
    footer: formatDate(a.publishedAt),
  }, SHARE_CACHE);
}
