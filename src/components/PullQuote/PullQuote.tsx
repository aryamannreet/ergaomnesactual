import styles from "./PullQuote.module.css";

/** One quote, one highlighted phrase. The quote must appear in the article text unchanged (checked in the CMS). */
export function PullQuote({ quote, highlight, attribution }: { quote: string; highlight?: string; attribution?: string }) {
  const at = highlight ? quote.indexOf(highlight) : -1;
  return (
    <figure className={styles.q}>
      <blockquote className={styles.text}>
        {at >= 0 && highlight ? (
          <>
            {quote.slice(0, at)}
            <mark className={styles.hl}>{highlight}</mark>
            {quote.slice(at + highlight.length)}
          </>
        ) : (
          quote
        )}
      </blockquote>
      {attribution && <figcaption className={styles.cite}>{attribution}</figcaption>}
    </figure>
  );
}
