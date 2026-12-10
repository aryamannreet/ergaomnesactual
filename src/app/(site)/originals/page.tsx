import Link from "next/link";
import { DirectoryPage } from "../../../components/Branch/Directory";
import { getText } from "../../../lib/text/site-text";

export const metadata = { title: "Originals", alternates: { canonical: "/originals" } };

export default async function Originals() {
  const t = await getText();
  return (
    <DirectoryPage title={t("originals.title")} description={t("originals.intro")}>
      <p>{t("originals.development")}</p>
      <p><Link className="t-label" href="/originals/archive">{t("originals.archive")} →</Link></p>
    </DirectoryPage>
  );
}
