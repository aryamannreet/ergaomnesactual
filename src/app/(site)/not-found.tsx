import Link from "next/link";
import { Button } from "../../components/Button";
import { getText } from "../../lib/text/site-text";
import styles from "./not-found.module.css";

export default async function NotFound() {
  const t = await getText();
  const routes = [
    { href: "/originals", label: t("originals.title"), text: t("originals.intro") },
    { href: "/publications", label: t("publications.title"), text: t("publications.intro") },
    { href: "/collections", label: t("home.collections"), text: "" },
  ];
  return (
    <div className={`page ${styles.page}`}>
      <header className={styles.hero}>
        <p className={`t-label ${styles.label}`}>{t("state.notFoundLabel")}</p>
        <p className={styles.numeral} aria-hidden="true">404</p>
        <h1 className={styles.title}>{t("state.notFoundHeading")}</h1>
        <p className={`t-lede ${styles.lede}`}>{t("state.notFoundDescription")}</p>
        <div className={styles.actions}>
          <Button href="/" kind="accent" size="l" arrow>{t("state.home")}</Button>
          <Button href="/search" kind="ghost" size="l">{t("state.search")}</Button>
        </div>
      </header>
      <section aria-labelledby="nf-browse" className={styles.browse}>
        <h2 id="nf-browse" className={`t-label ${styles.browseLabel}`}>{t("state.browse")}</h2>
        <ul className={styles.routes}>
          {routes.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className={styles.route}>
                <span className={styles.routeTitle}>{r.label} <span aria-hidden="true">→</span></span>
                {r.text && <span className={styles.routeText}>{r.text}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
