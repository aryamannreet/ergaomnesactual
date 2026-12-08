import Link from "next/link";
import type { CitationDTO, GlossaryTerm } from "../../lib/content/types";
import { MarginNote } from "./MarginNote";
import styles from "./Marginalia.module.css";

export type MarginLabels = { gloss: string; inTheGlossary: string };

/** One gloss note. `letter` and `term` come from the shared glossary, so a term defined once reads the same everywhere. */
export function GlossNote({ term, letter, labels }: { term: GlossaryTerm; letter: string; labels: MarginLabels }) {
  return (
    <MarginNote id={`gloss-${term._id}`} linkKey={`g:${term._id}`} summary={`${letter} / ${term.term}`}>
      <span className={styles.glossLabel}>{labels.gloss} {letter}</span>
      <h4 className={styles.glossTerm}>{term.term}</h4>
      <p className={styles.glossText}>{term.definition}</p>
      {term.slug && <Link className={styles.glossLink} href={`/glossary#${term.slug}`}>{labels.inTheGlossary}</Link>}
    </MarginNote>
  );
}

/** Slab tab with the number and short source, shown beside the paragraph that first cites it. */
export function SourceTab({ citation, n }: { citation: CitationDTO; n: number }) {
  return (
    <div className={styles.source} data-linkkey={`c:${citation._id}`}>
      <a href={`#cite-${n}`}><b>[{n}]</b>{citation.source}{citation.pinpoint ? `, ${citation.pinpoint}` : ""}</a>
    </div>
  );
}

export { styles as marginStyles };
