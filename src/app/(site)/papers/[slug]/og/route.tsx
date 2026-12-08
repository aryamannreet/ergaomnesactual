import { getPaper, getPapers } from "../../../../../lib/content/repo";
import { creditLine, formatDate } from "../../../../../lib/format";
import { renderOg, SHARE_CACHE } from "../../../../../lib/seo/og";
import { getSettings } from "../../../../../lib/settings/settings";
import { getText } from "../../../../../lib/text/site-text";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getPapers()).filter((p) => p.published).map((p) => ({ slug: p.slug }));
}

/** Share card for a paper. Stable address: /papers/<slug>/og */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, s, t] = await Promise.all([getPaper(slug), getSettings(), getText()]);
  if (!p) return new Response("Not found", { status: 404 });
  return renderOg({
    siteName: s.siteName,
    title: p.title,
    kicker: t("nav.papers"),
    byline: creditLine(p.credits, t("credit.anonymous")),
    footer: formatDate(p.publishedAt ?? p.submittedAt),
  }, SHARE_CACHE);
}
