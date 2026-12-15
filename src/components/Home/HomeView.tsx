import Link from "next/link";
import { cardLabels } from "../ArticlePage/ArticlePage";
import { ArticleCard } from "../ArticleCard/ArticleCard";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { WorkRows } from "../Branch/Directory";
import { Figure } from "../ImageTreatment/TreatedImage";
import { getCollections, getPublicWorks } from "../../lib/content/works";
import { DEFAULT_HOME_ORDER, type HOME_V2_SECTIONS } from "../../lib/content/home-sections";
import { runQuery } from "../../lib/content/source";
import { JsonLd } from "../JsonLd/JsonLd";
import { siteJsonLd } from "../../lib/seo/jsonld";
import { getSettings } from "../../lib/settings/settings";
import { getText } from "../../lib/text/site-text";
import { HomeAbout } from "./HomeAbout";
import styles from "../../app/(site)/page.module.css";

import { HOME_PROJECTION } from "../../lib/content/queries";
import type { PreviewScope } from "../../lib/sanity/preview";

export async function HomeView({ preview }: { preview?: PreviewScope }) {
  type Section = keyof typeof HOME_V2_SECTIONS;
  const [t, works, collections, settings, raw] = await Promise.all([getText(), getPublicWorks(), getCollections(), getSettings(), preview?.type === "settings" ? preview.fetch(`.homepage${HOME_PROJECTION}`) : runQuery("homeConfig")]);
  const config = raw as { v2Sections?: Section[]; feature?: string; leadId?: string; featuredIds?: string[]; originals?: string[]; publications?: string[]; collections?: string[] } | null;
  const order = Array.isArray(config?.v2Sections) ? [...new Set(config.v2Sections.filter((key) => DEFAULT_HOME_ORDER.includes(key)))] : DEFAULT_HOME_ORDER;
  const originals = works.filter((work) => work.branch === "originals");
  const publications = works.filter((work) => work.branch === "publications");
  function select<T extends { id: string }>(items: T[], pins: string[] | undefined) {
    if (!Array.isArray(pins)) return items.slice(0, 3);
    const rank = new Map(pins.map((id, index) => [id, index]));
    return [...items].sort((a, b) => (rank.get(a.id) ?? pins.length) - (rank.get(b.id) ?? pins.length)).slice(0, Math.max(3, Math.min(pins.length, 6)));
  }
  const featureId = config?.feature || config?.leadId;
  const featuredCollection = collections.find((item) => item.id === featureId);
  const lead = featuredCollection ? null : works.find((work) => work.id === featureId) ?? works.find((work) => "featured" in work && work.featured) ?? works[0];

  const blocks = {
    introduction: (
      <header key="introduction" className={styles.introduction}>
        <h1>{settings.tagline || t("home.title")}</h1>
        <p className="t-lede">{t("home.intro")}</p>
      </header>
    ),
    lead: (lead || featuredCollection) && (
      <section key="lead" aria-labelledby="home-featured" className={styles.lead}>
        <h2 id="home-featured" className={styles.head}>{t("home.lead")}</h2>
        {lead?.format === "article" && <ArticleCard article={lead} lead labels={cardLabels(t, lead)} />}
        {lead && lead.format !== "article" && (
          <>
            {"cover" in lead && lead.cover && <Figure image={lead.cover} sizes="(min-width: 1200px) 1152px, 100vw" />}
            <WorkRows works={[lead]} anonymous={t("credit.anonymous")} />
          </>
        )}
        {featuredCollection && (
          <>
            {featuredCollection.cover && <Figure image={featuredCollection.cover} sizes="(min-width: 1200px) 1152px, 100vw" />}
            <h3><Link href={`/collections/${featuredCollection.slug}`}>{featuredCollection.title}</Link></h3>
            <p>{featuredCollection.premise}</p>
          </>
        )}
      </section>
    ),
    branches: (
      <section key="branches" aria-label={t("home.branches")} className={styles.branches}>
        <div data-reveal="" className={styles.branch}>
          <h2 className={styles.branchTitle}><Link className={styles.branchLink} href="/originals">{t("originals.title")} <span className={styles.branchArrow} aria-hidden="true">→</span></Link></h2>
          <p className={styles.branchText}>{t("originals.intro")}</p>
        </div>
        <div data-reveal="" className={styles.branch}>
          <h2 className={styles.branchTitle}><Link className={styles.branchLink} href="/publications">{t("publications.title")} <span className={styles.branchArrow} aria-hidden="true">→</span></Link></h2>
          <p className={styles.branchText}>{t("publications.intro")}</p>
        </div>
      </section>
    ),
    about: <HomeAbout key="about" t={t} />,
    originals: originals.length > 0 && (
      <section key="originals" aria-labelledby="home-originals">
        <h2 id="home-originals" className={styles.head}>{t("home.recentOriginals")} <Link className={styles.more} href="/originals/archive">{t("originals.archive")}</Link></h2>
        <WorkRows works={select(originals, config?.originals)} anonymous={t("credit.anonymous")} />
      </section>
    ),
    latest: publications.length > 0 && (
      <section key="latest" aria-labelledby="home-latest">
        <h2 id="home-latest" className={styles.head}>{t("home.latestPublications")} <Link className={styles.more} href="/publications">{t("publications.title")}</Link></h2>
        <WorkRows works={select(publications, config?.publications ?? config?.featuredIds)} anonymous={t("credit.anonymous")} />
      </section>
    ),
    collections: collections.length > 0 && (
      <section key="collections" aria-labelledby="home-collections">
        <h2 id="home-collections" className={styles.head}>{t("home.collections")} <Link className={styles.more} href="/collections">{t("collections.title")}</Link></h2>
        <ol className={styles.papers}>
          {select(collections, config?.collections).map((item) => (
            <li key={item.id}>
              {item.identifier && <p className="t-label">{item.identifier}</p>}
              <h3><Link href={`/collections/${item.slug}`}>{item.title}</Link></h3>
              <p>{item.premise}</p>
            </li>
          ))}
        </ol>
      </section>
    ),
    contribute: <section key="contribute"><h2 className={styles.head}>{t("home.contribute")}</h2><Link href="/publications/contribute" className={styles.more}>{t("wfu.title")} →</Link></section>,
    newsletter: (
      <section key="newsletter"><NewsletterBlock heading={t("newsletter.heading")} text={t("newsletter.text")} label={t("newsletter.subscribe")} /></section>
    ),
  } as const;

  return (
    <div className={`page ${styles.home}`}>
      <JsonLd data={siteJsonLd(settings.siteName, settings.tagline)} />
      {!order.includes("introduction") && <h1 className="visually-hidden">{settings.siteName}</h1>}
      {order.map((key) => blocks[key] || null)}
    </div>
  );
}
