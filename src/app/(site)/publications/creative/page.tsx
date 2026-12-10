import Link from "next/link";
import { DirectoryPage, WorkRows } from "../../../../components/Branch/Directory";
import { getCreativeWorks } from "../../../../lib/content/works";
import { getText } from "../../../../lib/text/site-text";

export const metadata = { title: "Creative contributions", alternates: { canonical: "/publications/creative" } };

export default async function Creative() {
  const [works, t] = await Promise.all([getCreativeWorks(), getText()]);
  return (
    <DirectoryPage title="Creative contributions" eyebrow={t("publications.title")}>
      <p><Link href="/publications/creative/gallery">Visit the gallery archive</Link></p>
      <WorkRows works={works.filter((work) => work.branch === "publications")} anonymous={t("credit.anonymous")} />
    </DirectoryPage>
  );
}
