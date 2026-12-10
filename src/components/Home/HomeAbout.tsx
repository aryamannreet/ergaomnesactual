import Link from "next/link";
import type { TextFn } from "../../lib/text/site-text";
import styles from "./HomeAbout.module.css";

/** The institutional introduction and routes into the governing documents. */
export function HomeAbout({ t }: { t: TextFn }) {
  return (
    <section aria-labelledby="home-about" className={styles.block}>
      <div className={styles.panel}>
        <h2 id="home-about" className={styles.heading}>{t("home.about.heading")}</h2>
        <p className={styles.lede}>{t("home.about.lede")}</p>
        <p className={styles.principles}>{t("home.about.principles")}</p>
      </div>
      <div>
        <h3 className={styles.sub}>{t("home.about.label")}</h3>
        <ul className={styles.links}>
          <li><Link href="/about">{t("home.about.about")} <span aria-hidden="true">→</span></Link></li>
          <li><Link href="/institution/manifesto">{t("home.about.manifesto")} <span aria-hidden="true">→</span></Link></li>
          <li><Link href="/institution">{t("home.about.standards")} <span aria-hidden="true">→</span></Link></li>
        </ul>
      </div>
    </section>
  );
}
