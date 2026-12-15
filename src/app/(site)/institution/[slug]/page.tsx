import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupHub } from "../../../../components/Institution/Directory";
import { getSettings } from "../../../../lib/settings/settings";
import { InstrumentPage } from "../../../../components/Institution/InstrumentPage";
import { GROUPS, INSTRUMENTS, getInstrument, isGroupKey } from "../../../../lib/institution/registry";
import { groupText, groupTitle } from "../../../../lib/institution/labels";
import { absoluteUrl } from "../../../../lib/site-url";
import { getText } from "../../../../lib/text/site-text";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...GROUPS, ...INSTRUMENTS.map((d) => d.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getText();
  const canonical = absoluteUrl(`/institution/${slug}`);
  if (isGroupKey(slug)) return { title: groupTitle(t, slug), description: groupText(t, slug), alternates: { canonical } };
  const d = getInstrument(slug);
  return d ? { title: `${d.ref} ${d.title}`, description: d.summary, alternates: { canonical } } : {};
}

export default async function InstitutionSlug({ params }: Props) {
  const { slug } = await params;
  const [t, settings] = await Promise.all([getText(), getSettings()]);
  if (isGroupKey(slug)) return <GroupHub group={slug} t={t} />;
  const d = getInstrument(slug);
  if (!d) notFound();
  return <InstrumentPage doc={d} t={t} siteName={settings.siteName} />;
}
