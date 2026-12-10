import Link from "next/link";
import { DirectoryPage } from "../../components/Branch/Directory";
import { getText } from "../../lib/text/site-text";

export default async function NotFound() {
  const t = await getText();
  return <DirectoryPage title={t("state.notFound")} description={t("state.notFoundDescription")}>
    <p><Link href="/search">{t("state.search")}</Link></p>
  </DirectoryPage>;
}
