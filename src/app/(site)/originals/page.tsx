import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import Link from "next/link";
import { JsonLd } from "../../../components/JsonLd/JsonLd";
import { MediumGrid } from "../../../components/Originals/MediumGrid";
import { HeaderBand, LeadWork, MediumNav, Newsletter, PracticeBand } from "../../../components/Originals/Parts";
import styles from "../../../components/Originals/Originals.module.css";
import { ORIGINALS_COPY as C } from "../../../content/originals";
import { formatDate } from "../../../lib/format";
import { isMediumSlug } from "../../../lib/originals/mediums";
import { breadcrumbJsonLd } from "../../../lib/originals/seo";
import { countByMedium, getOriginals } from "../../../lib/originals/works";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Originals", description: C.lede, alternates: { canonical: "/originals" } };

type Props = { searchParams: Promise<{ medium?: string | string[] }> };

export default async function Originals({ searchParams }: Props) {
  const requested = (await searchParams).medium;
  const one = Array.isArray(requested) ? requested[0] : requested;
  if (one && isMediumSlug(one)) permanentRedirect(`/originals/${one}`);
  const works = await getOriginals();
  const counts = countByMedium(works);
  const [lead, ...rest] = works;
  return (
    <div className={`page ${styles.page}`}>
      <JsonLd data={breadcrumbJsonLd([["Originals", "/originals"]])} />
      <HeaderBand title={C.title} highlight={C.highlight} lede={C.lede} stats={[["Works", String(works.length)], ["Mediums", String(counts.length)], ["Latest", lead ? formatDate(lead.publishedAt) : "n/a"]]} />
      {lead ? (
        <>
          <MediumNav counts={counts.map((m) => ({ slug: m.slug, label: m.label, count: m.count }))} total={works.length} />
          <LeadWork work={lead} />
          {rest.length > 0 && <section aria-labelledby="all-works"><h2 id="all-works" className={styles.sectionHead} style={{ marginBottom: "var(--space-4)" }}>All works</h2><MediumGrid works={rest} start={1} /></section>}
        </>
      ) : (
        <section className={styles.empty} aria-labelledby="empty-h">
          <h2 id="empty-h" className={styles.sectionHead}>{C.empty}</h2>
          <p><Link href="/newsletter">Subscribe to hear when the first one is out →</Link></p>
        </section>
      )}
      <PracticeBand />
      <Newsletter />
    </div>
  );
}
