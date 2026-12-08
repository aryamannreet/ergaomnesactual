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

export function Footer({ siteName, tagline, text, links, social, labels }: { siteName: string; tagline: string; text: string; links: L[]; social: L[]; labels: FooterLabels }) {
  return (
    <footer className={styles.footer}>
      <div className={`page ${styles.inner}`}>
        <div>
          <p className={styles.name}>{siteName}</p>
          {tagline && <p className={styles.tagline}>{tagline}</p>}
        </div>
        {(links.length > 0 || social.length > 0) && (
          <div className={styles.lists}>
            {links.length > 0 && <nav aria-label={labels.nav}><List items={links} /></nav>}
            {social.length > 0 && <nav aria-label={labels.social}><List items={social} /></nav>}
          </div>
        )}
        {text && <p className={styles.note}>{text}</p>}
        <p className={styles.copy}>{labels.copyright}</p>
      </div>
    </footer>
  );
}
