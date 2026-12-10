import Link from "next/link";
import { isExternal } from "../../lib/safe/href";
import styles from "./Footer.module.css";

type L = { label: string; href: string };
export type FooterLabels = { nav: string; social: string; copyright: string; note: string };

function List({ items }: { items: L[] }) {
  return (
    <ul>
      {items.map((i) => (
        <li key={i.href + i.label}>
          {isExternal(i.href) ? <a href={i.href} rel="noopener noreferrer">{i.label}</a> : <Link href={i.href}>{i.label}</Link>}
        </li>
      ))}
    </ul>
  );
}

export function Footer({ siteName, tagline, text, links, groups, social, labels }: { siteName: string; tagline: string; text: string; links: L[]; groups: { heading: string; links: L[] }[]; social: L[]; labels: FooterLabels }) {
  const groupedLinks = new Set(groups.flatMap((group) => group.links.map(({ href }) => href)));
  const extraLinks = links.filter(({ href }) => !groupedLinks.has(href));
  return (
    <footer className={styles.footer}>
      <div className={`page ${styles.inner}`}>
        <div>
          <p className={styles.name}>{siteName}</p>
          {tagline && <p className={styles.tagline}>{tagline}</p>}
          {text && <p className={styles.note}>{text}</p>}
          <p className={styles.note}>{labels.note} <a href="https://aryamannreet.in">Aryamann Reet</a>.</p>
        </div>
        {(groups.length > 0 || extraLinks.length > 0 || social.length > 0) && (
          <div className={styles.lists}>
            {groups.map(({ heading, links }) => links.length > 0 && <nav key={heading} aria-label={heading}><h2 className="t-label">{heading}</h2><List items={links} /></nav>)}
            {extraLinks.length > 0 && <nav aria-label={labels.nav}><List items={extraLinks} /></nav>}
            {social.length > 0 && <nav aria-label={labels.social}><List items={social} /></nav>}
          </div>
        )}
        <p className={styles.copy}>{labels.copyright}</p>
      </div>
    </footer>
  );
}
