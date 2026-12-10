import Link from "next/link";
import { DirectoryPage } from "../../../../components/Branch/Directory";
import { getPublicWorks } from "../../../../lib/content/works";
import styles from "../../../../components/Branch/Directory.module.css";

export const metadata = { title: "Publications authors", alternates: { canonical: "/publications/authors" } };

export default async function Authors() {
  const works = await getPublicWorks();
  const authors = new Map<string, string>();
  for (const work of works.filter((item) => item.branch === "publications")) {
    for (const credit of work.credits) {
      if (credit.kind === "person" && credit.person.slug) authors.set(credit.person.slug, credit.person.displayName);
    }
  }
  return (
    <DirectoryPage title="Authors" eyebrow="Publications">
      {authors.size ? <ul className={styles.rows}>{[...authors].sort((a, b) => a[1].localeCompare(b[1])).map(([slug, name]) => <li key={slug}><Link href={`/author/${slug}`}>{name}</Link></li>)}</ul> : <p>No public author profiles are listed yet.</p>}
    </DirectoryPage>
  );
}
