import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PaperPage } from "../../../../components/PaperPage/PaperPage";
import { getPaper, getPapers } from "../../../../lib/content/repo";
import { JsonLd } from "../../../../components/JsonLd/JsonLd";
import { originalsPath, resolveMedium } from "../../../../lib/originals/mediums";
import { paperJsonLd } from "../../../../lib/seo/jsonld";
import { shareMetadata } from "../../../../lib/seo/meta";
import { getSettings } from "../../../../lib/settings/settings";
import { absoluteUrl } from "../../../../lib/site-url";
import { getText } from "../../../../lib/text/site-text";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPapers()).filter((p) => p.published).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPaper(slug);
  if (!p) return {};
  const description = p.abstract.slice(0, 200);
  return {
    title: p.title, description, alternates: { canonical: absoluteUrl(p.href) },
    ...shareMetadata({ siteName: (await getSettings()).siteName, title: p.title, description, path: p.href, imagePath: `${p.href}/og`, alt: p.title, publishedTime: p.publishedAt }),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const p = await getPaper(slug);
  if (!p) notFound();
  if (p.branch === "originals" && p.published) permanentRedirect(originalsPath(resolveMedium(p.medium?.slug, "paper"), p.canonicalSlug));
  if (p.canonicalSlug !== slug) permanentRedirect(p.href);
  const [t, settings] = await Promise.all([getText(), getSettings()]);
  return (
    <>
      <JsonLd data={paperJsonLd(p, settings.siteName)} />
      <PaperPage paper={p} siteName={settings.siteName} t={t} />
    </>
  );
}
