import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "../../../../components/JsonLd/JsonLd";
import { MediumGrid } from "../../../../components/Originals/MediumGrid";
import { HeaderBand, LeadWork, MediumNav, Newsletter } from "../../../../components/Originals/Parts";
import styles from "../../../../components/Originals/Originals.module.css";
import { formatDate } from "../../../../lib/format";
import { getMedium, isMediumSlug } from "../../../../lib/originals/mediums";
import { breadcrumbJsonLd } from "../../../../lib/originals/seo";
import { countByMedium, getOriginals } from "../../../../lib/originals/works";

export const revalidate = 3600;
type Props = { params: Promise<{ medium: string }> };

export async function generateStaticParams() {
  return countByMedium(await getOriginals()).map((m) => ({ medium: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = getMedium((await params).medium);
  if (!m) return {};
  return { title: m.label, description: m.description, alternates: { canonical: `/originals/${m.slug}` } };
}

export default async function MediumPage({ params }: Props) {
  const { medium } = await params;
  if (!isMediumSlug(medium)) notFound();
  const m = getMedium(medium)!;
  const all = await getOriginals();
  const works = all.filter((w) => w.medium === medium);
  if (!works.length) notFound();
  const counts = countByMedium(all);
  const at = counts.findIndex((c) => c.slug === medium);
  const prev = counts[at - 1], next = counts[at + 1];
  return (
    <div className={`page ${styles.page}`}>
      <JsonLd data={breadcrumbJsonLd([["Originals", "/originals"], [m.label, `/originals/${m.slug}`]])} />
      <HeaderBand label={`Erga Omnes / Originals / ${m.label}`} title={m.label} lede={m.description} stats={[["Works", String(works.length)], ["Latest", formatDate(works[0].publishedAt)]]} />
      <MediumNav counts={counts.map((c) => ({ slug: c.slug, label: c.label, count: c.count }))} total={all.length} current={medium} />
      <h2 className="visually-hidden">{m.plural}</h2>
      {works.length === 1 ? <LeadWork work={works[0]} heading={3} /> : <MediumGrid works={works} medium={medium} />}
      <nav className={styles.pager} aria-label="Neighbouring mediums">
        {prev ? <Link className={styles.chip} href={`/originals/${prev.slug}`}>← {prev.label}</Link> : <span />}
        {next ? <Link className={styles.chip} href={`/originals/${next.slug}`}>{next.label} →</Link> : <span />}
      </nav>
      <Newsletter />
    </div>
  );
}
