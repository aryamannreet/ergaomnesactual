import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { WorkView } from "../../../../components/Branch/WorkView";
import { getCreativeWork } from "../../../../lib/content/works";
import { originalsPath, resolveMedium } from "../../../../lib/originals/mediums";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const work = await getCreativeWork((await params).slug);
  if (!work) return {};
  return {
    title: work.seoTitle || work.title, description: work.seoDescription || work.description,
    alternates: { canonical: work.href },
    ...(work.cover && { openGraph: { images: [{ url: work.cover.url, alt: work.cover.alt }] } }),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const work = await getCreativeWork(slug);
  if (!work) notFound();
  if (work.branch === "originals") permanentRedirect(originalsPath(resolveMedium(work.medium?.slug, work.format), work.slug));
  if (work.slug !== slug) permanentRedirect(work.href);
  return <WorkView work={work} />;
}
