import Link from "next/link";
import { DirectoryPage } from "../../../components/Branch/Directory";
import styles from "../../../components/Branch/Directory.module.css";
import { getCollections } from "../../../lib/content/works";
import { getText } from "../../../lib/text/site-text";

export const metadata = { title: "Collections", alternates: { canonical: "/collections" } };

export default async function Collections() {
  const [collections, t] = await Promise.all([getCollections(), getText()]);
  return (
    <DirectoryPage title={t("collections.title")} description={t("collections.intro")}>
      {collections.length ? <ul className={styles.rows}>{collections.map((collection) => (
        <li key={collection.id}>
          {collection.identifier && <p className="t-label">{collection.identifier}</p>}
          <h2><Link href={`/collections/${collection.slug}`}>{collection.title}</Link></h2>
          <p>{collection.premise}</p>
        </li>
      ))}</ul> : <p>{t("collections.empty")}</p>}
    </DirectoryPage>
  );
}
