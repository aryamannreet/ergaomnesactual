import Link from "next/link";
import { cardLabels } from "../../components/ArticlePage/ArticlePage";
import { ArticleCard } from "../../components/ArticleCard/ArticleCard";
import { NewsletterBlock } from "../../components/NewsletterBlock/NewsletterBlock";
import { getHome } from "../../lib/content/repo";
import { creditLine, formatDate } from "../../lib/format";
import { JsonLd } from "../../components/JsonLd/JsonLd";
import { siteJsonLd } from "../../lib/seo/jsonld";
import { getSettings } from "../../lib/settings/settings";
import { getText } from "../../lib/text/site-text";
import { HomeAbout } from "../../components/Home/HomeAbout";
import styles from "./page.module.css";

export default async function Home() {
  const [t, home, settings] = await Promise.all([getText(), getHome(), getSettings()]);
  const empty = !home.lead;

  const blocks = {
    lead: home.lead && (
      <section key="lead" aria-label={t("home.lead")} className={styles.lead}>
        <ArticleCard article={home.lead} lead labels={cardLabels(t, home.lead)} />
      </section>
    ),
    about: <HomeAbout key="about" t={t} />,
    latest: home.cards.length > 0 && (
      <section key="latest" aria-labelledby="home-latest">
        <h2 id="home-latest" className={styles.head}>{t("home.latest")} <Link className={styles.more} href="/writing">{t("home.allWriting")}</Link></h2>
        <div className={styles.grid}>{home.cards.map((a) => <ArticleCard key={a.id} article={a} labels={cardLabels(t, a)} />)}</div>
      </section>
    ),
    papers: home.papers.length > 0 && (
      <section key="papers" aria-labelledby="home-papers">
        <h2 id="home-papers" className={styles.head}>{t("home.papers")} <Link className={styles.more} href="/writing?tab=papers">{t("home.allPapers")}</Link></h2>
        <ol className={styles.papers}>
          {home.papers.map((p) => (
            <li key={p.id} className={styles.paper}>
              <span className={styles.num} aria-hidden="true">{p.number}</span>
              <div>
                <h3><Link href={p.href}>{p.title}</Link></h3>
                <p>{[creditLine(p.credits, t("credit.anonymous")), formatDate(p.publishedAt)].filter(Boolean).join(" / ")}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    ),
    newsletter: (
      <section key="newsletter"><NewsletterBlock heading={t("newsletter.heading")} text={t("newsletter.text")} label={t("newsletter.subscribe")} /></section>
    ),
  } as const;

  return (
    <div className={`page ${styles.home}`}>
      <JsonLd data={siteJsonLd(settings.siteName, settings.tagline)} />
      <h1 className="visually-hidden">{t("home.title")}</h1>
      {empty && <p className={styles.empty}>{t("home.empty")}</p>}
      {home.order.map((k) => blocks[k] || null)}
    </div>
  );
}
