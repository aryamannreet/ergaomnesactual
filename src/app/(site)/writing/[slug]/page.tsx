import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ArticlePage } from "../../../../components/ArticlePage/ArticlePage";
import { getArticle, getArticles } from "../../../../lib/content/repo";
import { JsonLd } from "../../../../components/JsonLd/JsonLd";
import { originalsPath, resolveMedium } from "../../../../lib/originals/mediums";
import { creditNames } from "../../../../lib/seo/credit";
import { articleJsonLd } from "../../../../lib/seo/jsonld";
import { shareMetadata } from "../../../../lib/seo/meta";
import { getSettings } from "../../../../lib/settings/settings";
import { getText } from "../../../../lib/text/site-text";
import { absoluteUrl } from "../../../../lib/site-url";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return {};
  const t = await getText();
  const names = creditNames(a.credits, t("credit.anonymous"));
  return {
    title: a.title,
    description: a.lede,
    alternates: { canonical: absoluteUrl(a.href) },
    authors: names.length ? names.map((name) => ({ name })) : undefined,
    ...shareMetadata({ siteName: (await getSettings()).siteName, title: a.title, description: a.lede, path: a.href, imagePath: `${a.href}/og`, alt: a.title, publishedTime: a.publishedAt }),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  if (a.branch === "originals") permanentRedirect(originalsPath(resolveMedium(a.medium?.slug, "article"), a.canonicalSlug));
  if (a.canonicalSlug !== slug) permanentRedirect(a.href);
  const [t, settings] = await Promise.all([getText(), getSettings()]);
  return (
    <>
      <JsonLd data={articleJsonLd(a, settings.siteName)} />
      <ArticlePage article={a} siteName={settings.siteName} t={t} />
    </>
  );
}
