import Link from "next/link";
import { Button } from "../Button";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { ORIGINALS_COPY as C } from "../../content/originals";
import { formatDate } from "../../lib/format";
import { AUTHOR, getMedium, MEDIUMS } from "../../lib/originals/mediums";
import { formatRuntime, type OriginalCard } from "../../lib/originals/works";
import styles from "./Originals.module.css";

export function HeaderBand({ title, lede, label = C.label, stats, highlight }: { title: string; lede: string; label?: string; stats: [string, string][]; highlight?: string }) {
  const [before, after] = highlight && title.includes(highlight) ? title.split(highlight) : [title, ""];
  return (
    <header className={styles.band}>
      <div className={styles.bandMain}>
        <p className={styles.mono}>{label}</p>
        <h1>{before}{highlight && <span className={styles.hl}>{highlight}</span>}{after}</h1>
        <p className={styles.lede}>{lede}</p>
      </div>
      <div className={styles.bandStats}>
        <dl className={styles.stats}>{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
    </header>
  );
}

/** Real links; the current medium carries aria-current="page". */
export function MediumNav({ counts, total, current }: { counts: { slug: string; label: string; count: number }[]; total: number; current?: string }) {
  return (
    <nav className={styles.nav} aria-label="Originals by medium">
      <ul>
        <li><Link className={styles.chip} href="/originals" aria-current={current ? undefined : "page"}>All <small>({total})</small></Link></li>
        {counts.map((m) => <li key={m.slug}><Link className={styles.chip} href={`/originals/${m.slug}`} aria-current={current === m.slug ? "page" : undefined}>{m.label} <small>({m.count})</small></Link></li>)}
      </ul>
      <span className={styles.mono}>Sort: Newest</span>
    </nav>
  );
}

export function LeadWork({ work: w, numeral = "01", heading = 2 }: { work: OriginalCard; numeral?: string; heading?: 2 | 3 }) {
  const H = `h${heading}` as "h2" | "h3";
  const duration = formatRuntime(w.durationSeconds);
  return (
    <article className={styles.lead} aria-label={w.title}>
      <div className={styles.leadCover}>
        <span className={styles.ghost} aria-hidden="true">{numeral}</span>
        {w.cover ? <TreatedImage image={w.cover} ratio="hero" priority sizes="(min-width: 1000px) 700px, 100vw" /> : <div className={styles.slabBlock} aria-hidden="true">{getMedium(w.medium)?.label}</div>}
      </div>
      <div className={styles.leadText}>
        <div className={styles.tags}><span className={`${styles.tag} ${styles.tagMedium}`}>{getMedium(w.medium)?.label}</span><span className={`${styles.tag} ${styles.tagStatus}`}>Published</span></div>
        <H>{w.title}</H>
        {w.standfirst && <p>{w.standfirst}</p>}
        <p className={styles.meta}>{[formatDate(w.publishedAt), duration ?? (w.minutes ? `${w.minutes} min read` : undefined)].filter(Boolean).join(" / ")} / <a href={AUTHOR.url} rel="noopener noreferrer">{AUTHOR.name}</a></p>
        <div><Button href={w.href} kind="accent" size="l" arrow>View work</Button></div>
      </div>
    </article>
  );
}

export function PracticeBand() {
  return (
    <section className={styles.practice} aria-labelledby="practice-h">
      <div><h2 id="practice-h">{C.practiceHeading}</h2><p style={{ marginTop: "var(--space-3)" }}>{C.practiceText}</p></div>
      <ul>
        <li><Link href="/about">About the institution →</Link></li>
        <li><a href={AUTHOR.url} rel="noopener noreferrer">{AUTHOR.name} →</a></li>
      </ul>
    </section>
  );
}

export const Newsletter = () => <NewsletterBlock heading={C.newsletterHeading} text={C.newsletterText} label={C.newsletterLabel} defaultInterest="originals" />;
export { MEDIUMS };
