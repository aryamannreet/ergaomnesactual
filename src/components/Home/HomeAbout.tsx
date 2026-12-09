import Link from "next/link";
import { ABOUT_SECTIONS } from "../../content/about";
import type { TextFn } from "../../lib/text/site-text";
import styles from "./HomeAbout.module.css";

const publish = ABOUT_SECTIONS.find((s) => s.id === "publish")?.cards ?? [];

/** The "about the house" block under the lead story: who we are, what we publish, where to read the rules. */
export function HomeAbout({ t }: { t: TextFn }) {
  return (
    <section aria-labelledby="home-about" className={styles.block}>
      <div className={styles.panel}>
        <p className={styles.label}>{t("home.about.label")}</p>
        <h2 id="home-about" className={styles.heading}>{t("home.about.heading")}</h2>
        <p className={styles.lede}>{t("home.about.lede")}</p>
        <p className={styles.principles}>{t("home.about.principles")}</p>
        <ul className={styles.links}>
          <li><Link href="/about">{t("home.about.about")} <span aria-hidden="true">→</span></Link></li>
          <li><Link href="/institution/manifesto">{t("home.about.manifesto")} <span aria-hidden="true">→</span></Link></li>
          <li><Link href="/institution">{t("home.about.standards")} <span aria-hidden="true">→</span></Link></li>
        </ul>
      </div>
      <div>
        <h3 className={styles.sub}>{t("home.about.publishHeading")}</h3>
        <ul className={styles.cards}>
          {publish.map((c) => (
            <li key={c.title} className={styles.card}>
              <h4>{c.title}</h4>
              {c.tagline && <p className={styles.tagline}>{c.tagline}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
