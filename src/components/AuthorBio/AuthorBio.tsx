import Link from "next/link";
import type { Credit } from "../../lib/seo/credit";
import { authorHref } from "../../lib/seo/credit";
import { formatDate, joinMeta } from "../../lib/format";
import { isExternal, safeHref } from "../../lib/safe/href";
import { LogoMark } from "../Logo/Logo";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import styles from "./AuthorBio.module.css";

export type BioLabels = { anonymous: string; allPieces: string; contributor: string };

/** Slab block with the mark: shown for anonymous credits and for people without a photo. */
function MarkBlock({ size, className }: { size: number; className?: string }) {
  return <div className={`${styles.markBlock} ${className ?? ""}`} aria-hidden="true"><LogoMark size={size} /></div>;
}

/** Full block for the end of an article, and for the author page. Anonymous: slab, no bio, no link. */
export function AuthorBio({ credit, labels, pageTitle = false }: { credit: Credit; labels: BioLabels; pageTitle?: boolean }) {
  // On the author page the name is the page title (h1); at the end of an article it is a small heading (h3). Same look either way.
  const Name = pageTitle ? "h1" : "h3";
  if (credit.kind === "anonymous") {
    return (
      <div className={styles.bio}>
        <div className={styles.photo}><MarkBlock size={64} /></div>
        <div><Name className={styles.name}>{labels.anonymous}</Name></div>
      </div>
    );
  }
  const p = credit.person;
  const href = authorHref(credit);
  const links = p.links.map((l) => ({ label: l.label, href: safeHref(l.url) })).filter((l) => l.href !== "#" && isExternal(l.href));
  return (
    <div className={styles.bio}>
      <div className={styles.photo}>
        {p.photo ? <TreatedImage image={p.photo} ratio="portrait" sizes="140px" treatment="mono" /> : <MarkBlock size={64} />}
      </div>
      <div>
        <Name className={styles.name}>{p.displayName}</Name>
        <p className={styles.role}>{credit.role ?? p.role ?? labels.contributor}</p>
        {p.bio && <p className={styles.text}>{p.bio}</p>}
        <p className={styles.links}>
          {href && <Link href={href} className={styles.link}>{labels.allPieces}</Link>}
          {links.map((l) => <a key={l.href} href={l.href} className={styles.link} rel="noopener noreferrer">{l.label}</a>)}
        </p>
      </div>
    </div>
  );
}

/** Compact byline under the title. */
export function Byline({ credits, date, minutes, labels }: { credits: Credit[]; date?: string; minutes?: string; labels: BioLabels }) {
  return (
    <ul className={styles.byList}>
      {credits.map((c, i) => {
        const name = c.kind === "person" ? c.person.displayName : labels.anonymous;
        const href = authorHref(c);
        const role = c.kind === "person" ? (c.role ?? c.person.role ?? labels.contributor) : undefined;
        return (
          <li key={i} className={styles.by}>
            <div className={styles.avatar}>
              {c.kind === "person" && c.person.photo ? <TreatedImage image={c.person.photo} ratio="square" sizes="56px" treatment="mono" frameless /> : <MarkBlock size={32} className={styles.avatarMark} />}
            </div>
            <div>
              <p className={styles.byName}>{href ? <Link href={href}>{name}</Link> : name}</p>
              <p className={styles.byMeta}>{joinMeta([role, i === 0 && formatDate(date), i === 0 && minutes])}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
