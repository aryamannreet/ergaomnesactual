"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip } from "../Button/Controls";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import { LogoMark } from "../Logo/Logo";
import type { ContributorRow } from "../../lib/content/logic";
import type { PersonDTO } from "../../lib/content/types";
import { formatDate } from "../../lib/format";
import { isExternal, safeHref } from "../../lib/safe/href";
import styles from "./TeamPage.module.css";

export type TeamLabels = {
  founding: string; editors: string; advisers: string; contributors: string; people: string; shown: string; all: string; filter: string;
  name: string; section: string; pieces: string; piecesOne: string; piecesHeader: string; latest: string; footnote: string; allPieces: string; anonymousNote: string; none: string;
};

function Person({ p, small, labels }: { p: PersonDTO; small?: boolean; labels: TeamLabels }) {
  const links = p.links.map((l) => ({ label: l.label, href: safeHref(l.url) })).filter((l) => l.href !== "#" && isExternal(l.href));
  return (
    <article className={`${styles.card} ${small ? styles.sm : ""}`}>
      <div className={styles.photo}>
        {p.photo ? <TreatedImage image={p.photo} ratio="portrait" treatment="mono" frameless sizes="(min-width: 1000px) 25vw, 50vw" /> : <div className={styles.fallback} aria-hidden="true"><LogoMark size={56} /></div>}
      </div>
      <div className={styles.in}>
        <h3 className={styles.name}>{p.displayName}</h3>
        {p.role && <p className={styles.role}>{p.role}</p>}
        {p.bio && <p className={styles.bio}>{p.bio}</p>}
        {!small && (
          <p className={styles.links}>
            {p.slug && <Link href={`/author/${p.slug}`}>{labels.allPieces}</Link>}
            {links.map((l) => <a key={l.href} href={l.href} rel="noopener noreferrer">{l.label}</a>)}
          </p>
        )}
      </div>
    </article>
  );
}

export function TeamPage({ core, editors, advisers, contributors, labels, joinSlot }: {
  core: PersonDTO[]; editors: PersonDTO[]; advisers: PersonDTO[]; contributors: ContributorRow[]; labels: TeamLabels; joinSlot: React.ReactNode;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const sections = [...new Set(contributors.map((c) => c.section).filter((s): s is string => !!s))].sort();
  const rows = filter ? contributors.filter((c) => c.section === filter) : contributors;
  const people = (n: number) => labels.people.replace("{n}", String(n));
  return (
    <>
      {core.length > 0 && (
        <section className={styles.section} aria-labelledby="t-core">
          <h2 id="t-core" className={styles.h2}>{labels.founding} <span>{people(core.length)}</span></h2>
          <div className={styles.grid3}>{core.map((p) => <Person key={p._id} p={p} labels={labels} />)}</div>
        </section>
      )}
      {editors.length > 0 && (
        <section className={styles.section} aria-labelledby="t-ed">
          <h2 id="t-ed" className={styles.h2}>{labels.editors} <span>{people(editors.length)}</span></h2>
          <div className={styles.grid4}>{editors.map((p) => <Person key={p._id} p={p} small labels={labels} />)}</div>
        </section>
      )}
      {advisers.length > 0 && (
        <section className={styles.section} aria-labelledby="t-ad">
          <h2 id="t-ad" className={styles.h2}>{labels.advisers} <span>{people(advisers.length)}</span></h2>
          <div className={styles.grid3}>{advisers.map((p) => <div key={p._id} className={styles.adv}><h3>{p.displayName}</h3>{p.role && <p>{p.role}</p>}</div>)}</div>
        </section>
      )}
      <section className={styles.section} aria-labelledby="t-co">
        <h2 id="t-co" className={styles.h2}>{labels.contributors} <span role="status" aria-live="polite">{labels.shown.replace("{n}", String(rows.length))}</span></h2>
        {sections.length > 1 && (
          <div className={styles.chips} role="group" aria-label={labels.filter}>
            <Chip pressed={filter === null} onClick={() => setFilter(null)}>{labels.all}</Chip>
            {sections.map((s) => <Chip key={s} pressed={filter === s} onClick={() => setFilter(s)}>{s}</Chip>)}
          </div>
        )}
        {rows.length === 0 ? <p>{labels.none}</p> : (
          <table className={styles.table}>
            <thead><tr><th scope="col">{labels.name}</th><th scope="col">{labels.section}</th><th scope="col">{labels.piecesHeader}</th><th scope="col">{labels.latest}</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.slug}>
                  <th scope="row"><Link href={`/author/${c.slug}`}>{c.name}</Link></th>
                  <td>{c.section ?? ""}</td>
                  <td>{(c.count === 1 ? labels.piecesOne : labels.pieces).replace("{n}", String(c.count))}</td>
                  <td><Link href={c.latestHref}>{c.latestTitle}</Link> <time className={styles.date}>{formatDate(c.latestDate)}</time></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className={styles.note}>{labels.footnote}</p>
        {labels.anonymousNote && <p className={styles.note}>{labels.anonymousNote}</p>}
      </section>
      {joinSlot}
    </>
  );
}
