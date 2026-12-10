import Link from "next/link";
import type { ReactNode } from "react";
import { BRANCH_LABEL } from "../../lib/content/branch";
import { CREATIVE_FORMATS } from "../../lib/content/formats";
import type { Work } from "../../lib/content/works";
import { creditLine, formatDate } from "../../lib/format";
import styles from "./Directory.module.css";

export const formatNames = { article: "Article", paper: "Research paper", ...CREATIVE_FORMATS };

export function DirectoryPage({ title, eyebrow, description, children, slab = false, editorial = false }: { title: string; eyebrow?: string; description?: string; children?: ReactNode; slab?: boolean; editorial?: boolean }) {
  return (
    <div className={`page ${styles.page}`}>
      <header className={[styles.header, slab && styles.slab, editorial && styles.editorial].filter(Boolean).join(" ")}>
        {eyebrow && <div className="t-label">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p className="t-lede">{description}</p>}
      </header>
      {children}
    </div>
  );
}

export function WorkRows({ works, anonymous, empty = "No published works are listed here yet." }: { works: Work[]; anonymous: string; empty?: string }) {
  if (!works.length) return <p>{empty}</p>;
  return (
    <ul className={styles.rows}>
      {works.map((work) => (
        <li key={work.id}>
          <p className="t-label">{[BRANCH_LABEL[work.branch], formatNames[work.format], work.medium?.name, work.section?.name].filter(Boolean).join(" / ")}</p>
          <h3><Link href={work.href}>{work.title}</Link></h3>
          <p className="t-label">{[creditLine(work.credits, anonymous), work.publishedAt && formatDate(work.publishedAt)].filter(Boolean).join(" / ")}</p>
        </li>
      ))}
    </ul>
  );
}

export function CreativeCredits({ credits }: { credits: { name: string; role: string; slug?: string }[] }) {
  if (!credits.length) return null;
  return (
    <section className={styles.section} aria-label="Creative credits">
      <h2 className="t-h3">Creative credits</h2>
      <dl className={styles.rows}>
        {credits.map(({ name, role }, index) => <div key={`${name}-${role}-${index}`}><dt className="t-label">{role}</dt><dd>{name}</dd></div>)}
      </dl>
    </section>
  );
}
