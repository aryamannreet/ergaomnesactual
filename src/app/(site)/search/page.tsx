import Link from "next/link";
import { DirectoryPage, formatNames } from "../../../components/Branch/Directory";
import styles from "../../../components/Branch/Directory.module.css";
import { Button } from "../../../components/Button";
import { BRANCH_LABEL } from "../../../lib/content/branch";
import { getCollections, getIndexedWorkIds, getPublicWorks } from "../../../lib/content/works";

export const metadata = { title: "Search", robots: { index: false, follow: true } };

type Params = Promise<Record<string, string | string[] | undefined>>;
const valueOf = (value: string | string[] | undefined) => typeof value === "string" ? value.trim().slice(0, 120) : "";
const options = (items: string[]) => [...new Set(items.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const norm = (value: string) => value.normalize("NFKC").toLocaleLowerCase();

function Filter({ name, label, value, choices }: { name: string; label: string; value: string; choices: string[] }) {
  return <label>{label}<select name={name} defaultValue={value}><option value="">All</option>{choices.map((choice) => <option key={choice}>{choice}</option>)}</select></label>;
}

export default async function Search({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const q = valueOf(params.q);
  const branch = valueOf(params.branch);
  const medium = valueOf(params.medium);
  const format = valueOf(params.format);
  const discipline = valueOf(params.discipline);
  const author = valueOf(params.author);
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const indexedTerms = norm(q).match(/[\p{L}\p{N}]+/gu)?.slice(0, 12).map((word) => `${word}*`) ?? [];
  const [works, collections, indexed] = await Promise.all([getPublicWorks(), getCollections(), getIndexedWorkIds(indexedTerms)]);
  const ids = new Set(indexed);
  const entries = [
    ...works.map((item) => ({
      id: item.id, href: item.href, title: item.title, branch: BRANCH_LABEL[item.branch],
      medium: item.medium?.name ?? (item.format === "article" || item.format === "paper" ? "Text" : ""),
      format: formatNames[item.format], discipline: item.section?.name ?? "",
      authors: [
        ...item.credits.flatMap((credit) => credit.kind === "person" ? [credit.person.displayName] : []),
        ...item.creativeCredits.map((credit) => credit.name),
      ],
      description: "abstract" in item ? item.abstract : "lede" in item ? item.lede : "description" in item ? item.description : undefined,
      tags: "keywords" in item ? item.keywords : "tags" in item ? item.tags : [],
    })),
    ...collections.map((item) => ({
      id: item.id, href: `/collections/${item.slug}`, title: item.title, branch: "Collections", medium: "",
      format: "Collection", discipline: "", authors: item.creativeCredits.map((credit) => credit.name),
      description: [item.premise, item.description].filter(Boolean).join(" "), tags: [],
    })),
  ];
  const results = entries.filter((entry) => {
    if (branch && branch !== entry.branch || medium && medium !== entry.medium || format && format !== entry.format ||
        discipline && discipline !== entry.discipline || author && !entry.authors.includes(author)) return false;
    const haystack = norm([entry.title, entry.description, entry.branch, entry.medium, entry.format, entry.discipline, ...entry.authors, ...entry.tags].join(" "));
    return terms.every((term) => haystack.includes(term)) || ids.has(entry.id);
  });

  return (
    <DirectoryPage title="Search">
      <form action="/search" className={styles.filters} role="search">
        <label>Search published work<input maxLength={120} name="q" type="search" defaultValue={q} /></label>
        <Filter name="branch" label="Branch or collection" value={branch} choices={["Originals", "Publications", "Collections"]} />
        <Filter name="medium" label="Medium" value={medium} choices={options(entries.map((entry) => entry.medium))} />
        <Filter name="format" label="Format" value={format} choices={options(entries.map((entry) => entry.format))} />
        <Filter name="discipline" label="Discipline" value={discipline} choices={options(entries.map((entry) => entry.discipline))} />
        <Filter name="author" label="Author or creator" value={author} choices={options(entries.flatMap((entry) => entry.authors))} />
        <Button type="submit">Search</Button>
      </form>
      <section className={styles.section} aria-labelledby="search-results">
        <h2 id="search-results">{results.length} {results.length === 1 ? "result" : "results"}</h2>
        {results.length ? <ul className={styles.rows}>{results.map((entry) => (
          <li key={entry.id}>
            <p className="t-label">{[entry.branch, entry.format, entry.medium, entry.discipline].filter(Boolean).join(" / ")}</p>
            <h3><Link href={entry.href}>{entry.title}</Link></h3>
            {entry.description && <p>{entry.description}</p>}
          </li>
        ))}</ul> : <p>No published work matches these terms and filters. <Link href="/search">Clear search</Link>.</p>}
      </section>
    </DirectoryPage>
  );
}
