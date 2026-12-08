/** BibTeX and RIS generated from the paper record. Plain strings; escaped for each format. */
export type CiteInput = { slug: string; title: string; authors: string[]; year: string; siteName: string; url: string; doi?: string; abstract?: string };

const bibEscape = (s: string) => s.replace(/[\\{}]/g, (m) => `\\${m}`).replace(/[%&$#_]/g, (m) => `\\${m}`);
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function toBibtex(c: CiteInput): string {
  const key = `erga-omnes-${c.slug}`.replace(/[^a-z0-9-]/gi, "");
  const lines = [
    `  title = {${bibEscape(oneLine(c.title))}}`,
    `  author = {${c.authors.map((a) => bibEscape(oneLine(a))).join(" and ")}}`,
    `  year = {${c.year}}`,
    `  journal = {${bibEscape(oneLine(c.siteName))}}`,
    `  url = {${c.url}}`,
  ];
  if (c.doi) lines.push(`  doi = {${bibEscape(oneLine(c.doi))}}`);
  return `@article{${key},\n${lines.join(",\n")}\n}`;
}

export function toRis(c: CiteInput): string {
  const rows = ["TY  - JOUR", `TI  - ${oneLine(c.title)}`, ...c.authors.map((a) => `AU  - ${oneLine(a)}`), `PY  - ${c.year}`, `JO  - ${oneLine(c.siteName)}`, `UR  - ${c.url}`];
  if (c.doi) rows.push(`DO  - ${oneLine(c.doi)}`);
  if (c.abstract) rows.push(`AB  - ${oneLine(c.abstract)}`);
  rows.push("ER  - ");
  return rows.join("\n");
}

/** One plain-text line for "Cite this paper". */
export function toPlain(c: CiteInput): string {
  return `${c.authors.join(", ")} (${c.year}). ${oneLine(c.title)}. ${c.siteName}. ${c.url}`;
}
