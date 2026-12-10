import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { DetailPage } from "../../../../../components/Originals/DetailPage";
import { getMedium, isMediumSlug, originalsPath } from "../../../../../lib/originals/mediums";
import { detailMetadata } from "../../../../../lib/originals/seo";
import { detailSlug, getOriginalDetail, getOriginals } from "../../../../../lib/originals/works";
import { getSettings } from "../../../../../lib/settings/settings";
import { getText } from "../../../../../lib/text/site-text";

export const revalidate = 3600;
type Props = { params: Promise<{ medium: string; slug: string }> };

export async function generateStaticParams() {
  return (await getOriginals()).map((w) => ({ medium: w.medium, slug: w.slug }));
}

async function load(medium: string, slug: string) {
  if (!isMediumSlug(medium)) notFound();
  const detail = await getOriginalDetail(slug);
  if (!detail) notFound();
  const canonical = originalsPath(detail.medium, detailSlug(detail));
  // Wrong medium in the address, or an old slug: send readers to the one canonical address.
  if (canonical !== originalsPath(medium, slug)) permanentRedirect(canonical);
  return { detail, canonical };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { medium, slug } = await params;
  if (!isMediumSlug(medium)) return {};
  const detail = await getOriginalDetail(slug);
  if (!detail) return {};
  return detailMetadata(detail, originalsPath(detail.medium, detailSlug(detail)), getMedium(detail.medium)!.label);
}

export default async function Page({ params }: Props) {
  const { medium, slug } = await params;
  const { detail, canonical } = await load(medium, slug);
  const [all, t, settings] = await Promise.all([getOriginals(), getText(), getSettings()]);
  const at = all.findIndex((w) => w.slug === detailSlug(detail));
  const related = all.filter((w) => w.medium === detail.medium && w.slug !== detailSlug(detail)).slice(0, 3);
  return <DetailPage detail={detail} href={canonical} related={related} prev={all[at - 1]} next={all[at + 1]} t={t} siteName={settings.siteName} />;
}
