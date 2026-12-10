import { DirectoryPage, WorkRows } from "../../../../components/Branch/Directory";
import Link from "next/link";
import { getOriginalsMediums, getPublicWorks } from "../../../../lib/content/works";
import { getText } from "../../../../lib/text/site-text";

export const metadata = { title: "Originals archive", alternates: { canonical: "/originals/archive" } };

export default async function Archive() {
  const [works, t, mediums] = await Promise.all([getPublicWorks(), getText(), getOriginalsMediums()]);
  return (
    <DirectoryPage title={t("originals.archive")}>
      {!!mediums.length && <nav aria-label="Originals by medium"><ul>{mediums.map((medium) => <li key={medium.slug}><Link href={`/originals/${medium.slug}`}>{medium.name}</Link></li>)}</ul></nav>}
      <WorkRows works={works.filter((work) => work.branch === "originals")} anonymous={t("credit.anonymous")} />
    </DirectoryPage>
  );
}
