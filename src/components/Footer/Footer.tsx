import Link from "next/link";
import { isExternal } from "../../lib/safe/href";
import { buildFooterGroups, footerDescription, type FooterGroup, type FooterLink } from "../../lib/footer";
import styles from "./Footer.module.css";

export type FooterLabels = { nav: string; social: string; copyright: string; note: string; legal: string };

function List({ items }: { items: FooterLink[] }) {
  return (
    <ul className={styles.list}>
      {items.map((i) => (
        <li key={i.href + i.label}>
          {isExternal(i.href) ? <a href={i.href} rel="noopener noreferrer">{i.label}</a> : <Link href={i.href}>{i.label}</Link>}
        </li>
      ))}
    </ul>
  );
}

export function Footer({ siteName, tagline, text, links, groups, social, labels }: { siteName: string; tagline: string; text: string; links: FooterLink[]; groups: FooterGroup[]; social: FooterLink[]; labels: FooterLabels }) {
  const columns = buildFooterGroups(groups, links, labels.legal);
  const description = footerDescription(text, tagline);
  const legal = columns.find((g) => g.heading === labels.legal);
  const main = columns.filter((g) => g !== legal);
  if (social.length > 0) main.push({ heading: labels.social, links: social });
  return (
    <footer className={styles.footer}>
      <div className={`page ${styles.inner}`}>
        <div className={styles.about}>
          <p className={styles.name}>{siteName}</p>
          {tagline && <p className={styles.tagline}>{tagline}</p>}
          {description && <p className={styles.description}>{description}</p>}
          <p className={styles.founded}>{labels.note} <a href="https://aryamannreet.in">Aryamann Reet</a>.</p>
        </div>
        {columns.length > 0 && (
          <div className={styles.groups}>
            {main.map(({ heading, links }) => (
              <nav key={heading} aria-labelledby={`footer-${heading}`} className={styles.group}>
                <h2 id={`footer-${heading}`} className={styles.label}>{heading}</h2>
                <List items={links} />
              </nav>
            ))}
            {legal && (
              <nav aria-labelledby={`footer-${legal.heading}`} className={`${styles.group} ${styles.legal}`}>
                <h2 id={`footer-${legal.heading}`} className={styles.label}>{legal.heading}</h2>
                <List items={legal.links} />
              </nav>
            )}
          </div>
        )}
        <p className={styles.copy}>{labels.copyright}</p>
      </div>
    </footer>
  );
}
