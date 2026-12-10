import Link from "next/link";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { Tag } from "../Tag/Tag";
import { Notice } from "../Notice/Notice";
import { ABOUT_HERO, ABOUT_SECTIONS, type AboutSection } from "../../content/about";
import { registerCounts } from "../../lib/institution/registry";
import type { TextFn } from "../../lib/text/site-text";
import styles from "./About.module.css";

function Body({ s }: { s: AboutSection }) {
  const at = s.stackAt ?? 0;
  const stack = s.stack && (
    <ul className={styles.stack}>{s.stack.map((x) => <li key={x}>{x}</li>)}</ul>
  );
  return (
    <>
      {s.lead && <p className={styles.lead}>{s.lead}</p>}
      {s.stack && at === 0 && stack}
      {s.paragraphs.map((p, i) => (
        <div key={p} className={styles.para}>
          <p>{p}</p>
          {s.stack && at === i + 1 && stack}
        </div>
      ))}
      {s.cards && (
        <ul className={`${styles.cards} ${s.cards.length > 4 ? styles.cardsMany : ""}`}>
          {s.cards.map((c) => (
            <li key={c.title} className={styles.card}>
              <h3>{c.title}</h3>
              {c.tagline && <p className={styles.tagline}>{c.tagline}</p>}
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      {s.links && (
        <p className={styles.links}>
          {s.links.map((l) => <Link key={l.href + l.label} href={l.href}>{l.label} <span aria-hidden="true">→</span></Link>)}
        </p>
      )}
    </>
  );
}

export function AboutPage({ t }: { t: TextFn }) {
  const { published, total } = registerCounts();
  return (
    <div className={`page ${styles.page}`}>
      <header className={styles.hero}>
        <Tag kind="guide">{t("about.tag")}</Tag>
        <h1 className={styles.title}>
          {ABOUT_HERO.line1} <mark className={styles.mark}>{ABOUT_HERO.line2}</mark>
        </h1>
        <p className={styles.heroLede}>{ABOUT_HERO.lede}</p>
      </header>

      <div className={styles.layout}>
        <nav className={styles.rail} aria-label={t("about.contents")}>
          <p className={styles.railHead}>{t("about.contents")}</p>
          <ol>
            {ABOUT_SECTIONS.map((s) => (
              <li key={s.id}><a href={`#${s.id}`}><span>{s.n}</span>{s.title}</a></li>
            ))}
          </ol>
        </nav>
        <div className={styles.sections}>
          {ABOUT_SECTIONS.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={styles.section}>
              <h2 id={`${s.id}-h`} className={styles.h2}><span className={styles.n}>{s.n}</span>{s.title}</h2>
              <Body s={s} />
              {s.id === "open" && (
                <div className={styles.notice}>
                  <Notice kind="editors-note" label={t("institution.notice.label")}>
                    <p>{t("about.published", { n: published, total })}</p>
                  </Notice>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      <NewsletterBlock heading={t("about.cta.heading")} text={t("about.cta.text")} label={t("about.cta.action")} href="/publications/contribute" />
    </div>
  );
}
