import Link from "next/link";
import { getInstrument, instrumentHref } from "../../lib/institution/registry";
import styles from "./InstrumentLinks.module.css";

/**
 * A small panel that points readers from a page to the instruments that govern it (the Write for us page to the
 * Editorial Code, an article to the corrections procedure, and so on). Heading and text come from Site text.
 */
export function InstrumentLinks({ slugs, heading, text }: { slugs: string[]; heading: string; text?: string }) {
  const docs = slugs.map((s) => getInstrument(s)).filter((d): d is NonNullable<ReturnType<typeof getInstrument>> => !!d);
  if (docs.length === 0) return null;
  return (
    <section className={styles.panel} aria-labelledby={`il-${slugs[0]}`}>
      <div>
        <h2 id={`il-${slugs[0]}`} className={styles.heading}>{heading}</h2>
        {text && <p className={styles.text}>{text}</p>}
      </div>
      <ul className={styles.list}>
        {docs.map((d) => (
          <li key={d.slug}><Link href={instrumentHref(d.slug)}><span>{d.ref}</span>{d.title}</Link></li>
        ))}
      </ul>
    </section>
  );
}
