import { notFound } from "next/navigation";
import { DirectoryPage, WorkRows } from "../../../../components/Branch/Directory";
import { getOriginalsMediums, getPublicWorks } from "../../../../lib/content/works";
import { getText } from "../../../../lib/text/site-text";

type Props = { params: Promise<{ medium: string }> };

export async function generateMetadata({ params }: Props) {
  const { medium } = await params;
  const current = (await getOriginalsMediums()).find((item) => item.slug === medium);
  return current ? { title: current.name, description: current.description, alternates: { canonical: `/originals/${medium}` } } : {};
}

export default async function MediumArchive({ params }: Props) {
  const { medium } = await params;
  const [mediums, works, t] = await Promise.all([getOriginalsMediums(), getPublicWorks(), getText()]);
  const current = mediums.find((item) => item.slug === medium);
  if (!current) notFound();
  return <DirectoryPage title={current.name} eyebrow={t("originals.title")} description={current.description}>
    <WorkRows works={works.filter((work) => work.branch === "originals" && work.medium?.slug === medium)} anonymous={t("credit.anonymous")} />
  </DirectoryPage>;
}
