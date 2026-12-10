import type { CitationDTO } from "../../lib/content/types";
import { safeHref } from "../../lib/safe/href";
import { formatDate } from "../../lib/format";
import styles from "./Citations.module.css";

export type CitationLabels = {
  title: string;
  /** "{n} sources" already filled in. */
  count: string;
  types: Record<CitationDTO["type"], string>;
  openSource: string;
  archivedCopy: string;
  notAvailable: string;
  /** "Accessed {date}" with {date} left in. */
  accessed: string;
  pinpoint: string;
};

/**
 * The record: every source behind a piece. Numbers come from the order the citations are
 * used in the text (see analyse()), so the list and the superscripts cannot drift apart.
 */
export function Citations({ citations, labels, headingLevel = 2, backLinks = false }: { citations: CitationDTO[]; labels: CitationLabels; headingLevel?: 2 | 3; backLinks?: boolean }) {
  if (citations.length === 0) return null;
  const H = `h${headingLevel}` as "h2" | "h3";
  return (
    <section className={styles.record} aria-labelledby="the-record">
      <H id="the-record" className={styles.heading}>
        {labels.title} <small>{labels.count}</small>
      </H>
      <ol className={styles.list}>
        {citations.map((c, i) => {
          const open = c.url ? safeHref(c.url) : "#";
          const archived = c.archivedUrl ? safeHref(c.archivedUrl) : "#";
          const accessed = formatDate(c.accessDate);
          return (
            <li key={c._id} id={`cite-${i + 1}`} className={styles.item}>
              <span className={styles.n}>{i + 1}</span>
              <span className={`${styles.type} ${c.type === "court" ? styles.court : ""}`}>{labels.types[c.type]}</span>
              <span className={styles.source}>
                {c.source}
                {c.pinpoint && <span className={styles.pin}>{labels.pinpoint} {c.pinpoint}</span>}
                <span className={styles.links}>
                  {open !== "#" && <a href={open} rel="noopener noreferrer">{labels.openSource}</a>}
                  {archived !== "#" && <a href={archived} rel="noopener noreferrer">{labels.archivedCopy}</a>}
                  {open === "#" && archived === "#" && <span className={styles.none}>{labels.notAvailable}</span>}
                </span>
              </span>
              <span className={styles.accessed}>{accessed && labels.accessed.replace("{date}", accessed)}{backLinks && <a href={`#ref-${i + 1}`} aria-label={`Back to note ${i + 1} in the text`}> ↩</a>}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
