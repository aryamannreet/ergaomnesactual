import Link from "next/link";
import { InstrumentLinks } from "../../components/Institution/InstrumentLinks";
import type { ArticleView } from "../../lib/content/repo";
import { headingsOf } from "../../lib/content/logic";
import { creditLine, formatDate, formatDateLong, isoDate, joinMeta } from "../../lib/format";
import { absoluteUrl } from "../../lib/site-url";
import type { TextFn } from "../../lib/text/site-text";
import type { SiteTextKey } from "../../lib/text/defaults";
import { ArticleCard } from "../ArticleCard/ArticleCard";
import { AuthorBio, Byline } from "../AuthorBio/AuthorBio";
import { CreativeCredits } from "../Branch/Directory";
import { BRANCH_LABEL } from "../../lib/content/branch";
import { Citations } from "../Citations/Citations";
import { Figure } from "../ImageTreatment/TreatedImage";
import { MarginSync } from "../Marginalia/MarginSync";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { Notice, type NoticeKind } from "../Notice/Notice";
import { PortableBody } from "../PortableBody/PortableBody";
import { Tag } from "../Tag/Tag";
import { RailActions, RailContents } from "./RailClient";
import { shareLabels } from "./shareLabels";
import { toBibtex, toPlain, toRis } from "../../lib/content/cite-export";
import styles from "./ArticlePage.module.css";

const NOTICE_KEY: Record<NoticeKind, SiteTextKey> = {
  correction: "notice.correction", "editors-note": "notice.editorsNote", disclosure: "notice.disclosure", disclaimer: "notice.disclaimer",
};
const LABEL_KEY = { explainer: "tag.explainer", analysis: "tag.analysis", opinion: "tag.opinion", guide: "tag.guide" } as const;

export const noticeParagraphs = (text: string) => text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

export function citationLabels(t: TextFn, count: number) {
  return {
    title: t("record.title"),
    count: t(count === 1 ? "record.countOne" : "record.countMany", { n: count }),
    types: { court: t("citation.court"), statute: t("citation.statute"), treaty: t("citation.treaty"), resolution: t("citation.resolution"), report: t("citation.report"), article: t("citation.article"), interview: t("citation.interview"), other: t("citation.other") },
    openSource: t("record.openSource"), archivedCopy: t("record.archivedCopy"), notAvailable: t("record.notAvailable"), accessed: t("record.accessed", { date: "{date}" }), pinpoint: t("record.pinpoint"),
  };
}

export function bioLabels(t: TextFn) {
  return { anonymous: t("credit.anonymous"), allPieces: t("author.allPieces"), contributor: t("author.contributor") };
}

export function cardLabels(t: TextFn, a: { label: keyof typeof LABEL_KEY; minutes: number }) {
  return { label: t(LABEL_KEY[a.label]), minutes: t("meta.minutes", { n: a.minutes }), anonymous: t("credit.anonymous") };
}

export function ArticlePage({ article: a, siteName, t }: { article: ArticleView; siteName: string; t: TextFn }) {
  const url = absoluteUrl(a.href);
  const names = creditLine(a.credits, t("credit.anonymous"));
  const headings = headingsOf(a.body);
  const topNotices = a.notices.filter((n) => n.showAtTop);
  const otherNotices = a.notices.filter((n) => !n.showAtTop && n.kind !== "correction");
  const corrections = a.notices.filter((n) => n.kind === "correction");

  const stamp = [
    a.factCheckedAt ? t("stamp.checked", { date: formatDateLong(a.factCheckedAt) }) : null,
    a.secondReader ? t("stamp.reader", { name: a.secondReader }) : null,
    a.termCount > 0 ? t(a.termCount === 1 ? "stamp.termsOne" : "stamp.termsMany", { n: a.termCount }) : null,
  ].filter(Boolean);

  const citeInput = { slug: a.slug, title: a.title, authors: [names], year: String(new Date(a.publishedAt).getUTCFullYear()), siteName, url };
  const citeData = { plain: toPlain(citeInput), bibtex: toBibtex(citeInput), ris: toRis(citeInput), fileBase: `erga-omnes-${a.slug}` };

  const rail = [
    ...headings.filter((h) => h.level === 2).map((h) => ({ id: h.id, label: h.text })),
    { id: "notes", label: t("article.notes") },
    ...(a.citations.length ? [{ id: "the-record", label: t("record.title") }] : []),
    { id: "author", label: t("article.about") },
  ];

  return (
    <article className={`page ${styles.page}`}>
      <p className="print-only">{siteName} / {url}</p>
      {topNotices.map((n) => (
        <div key={n._id} className={styles.topNotice}>
          <Notice kind={n.kind} label={t(NOTICE_KEY[n.kind])} date={n.date}>{noticeParagraphs(n.text).map((p, i) => <p key={i}>{p}</p>)}</Notice>
        </div>
      ))}

      <nav aria-label={t("article.breadcrumb")} className={styles.crumb}>
        <Link href={`/${a.branch}`}>{BRANCH_LABEL[a.branch]}</Link>
        {a.section && <> / <Link href={`/writing?section=${encodeURIComponent(a.section.slug)}`}>{a.section.name}</Link></>}
      </nav>

      <header className={styles.head} data-seq="">
        <div className={styles.headMain}>
          <Tag kind={a.label}>{t(LABEL_KEY[a.label])}</Tag>
          <h1 className={styles.title}>{a.title}</h1>
          {a.lede && <p className={styles.lede}>{a.lede}</p>}
          <div className={styles.bylineRow}>
            <Byline credits={a.credits} date={a.publishedAt} minutes={t("meta.minRead", { n: a.minutes })} labels={bioLabels(t)} />
          </div>
          {a.updatedAt && <p className={styles.updated}>{t("article.updated", { date: formatDate(a.updatedAt) })}</p>}
        </div>
        <aside className={styles.stamp} aria-label={t("stamp.title")}>
          <h2 className={styles.stampTitle}>{t("stamp.title")}</h2>
          <p>{stamp.length ? stamp.join(" ") : t("stamp.none")}</p>
          <time className="visually-hidden" dateTime={isoDate(a.publishedAt)}>{formatDate(a.publishedAt)}</time>
        </aside>
      </header>

      {a.hero && <div className={styles.hero}><Figure image={a.hero} ratio="hero" sizes="(min-width: 1200px) 1152px, 100vw" priority /></div>}

      <div className={styles.layout}>
        <aside className={styles.rail}>
          <div className={styles.railSticky}>
            <RailContents title={t("article.onThisPage")} items={rail} />
            <RailActions title={t("article.useIt")} labels={shareLabels(t)} cite={citeData} url={url} shareTitle={a.title} />
          </div>
        </aside>

        <div className={styles.content}>
          <MarginSync />
          <PortableBody body={a.body} analysis={a.analysis} labels={{ gloss: t("margin.gloss"), inTheGlossary: t("margin.inTheGlossary") }} />

          <div className={styles.single}>
            <section id="notes" className={styles.section} aria-labelledby="notes-h">
              <h2 id="notes-h" className={styles.sectionHead}>{t("article.notes")}</h2>
              <div className={styles.stack}>
                <Notice kind="disclosure" label={t("notice.disclosure")}>
                  <p>{a.disclosure && !a.nothingToDisclose ? a.disclosure : t("article.noDisclosure")}</p>
                </Notice>
                {otherNotices.map((n) => (
                  <Notice key={n._id} kind={n.kind} label={t(NOTICE_KEY[n.kind])} date={n.date}>{noticeParagraphs(n.text).map((p, i) => <p key={i}>{p}</p>)}</Notice>
                ))}
                <InstrumentLinks slugs={["editorial-code", "publication", "copyright"]} heading={t("institution.links.article.heading")} text={t("institution.links.article.text")} />
                <Notice kind="disclaimer" label={t("notice.disclaimer")}>
                  <p>{t("article.disclaimer")} <Link href={`/contact?topic=correction&about=${encodeURIComponent(a.href)}`}>{t("article.reportError")}</Link></p>
                </Notice>
              </div>
            </section>

            <Citations citations={a.citations} labels={citationLabels(t, a.citations.length)} />
            {a.citations.length > 0 && a.factCheckedAt && (
              <p className={styles.verified}>{t("record.verified", { date: formatDateLong(a.factCheckedAt) })}</p>
            )}

            <section id="author" className={styles.section} aria-labelledby="author-h">
              <h2 id="author-h" className={styles.sectionHead}>{t("article.about")}</h2>
              <div className={styles.stack}>{a.credits.map((c, i) => <AuthorBio key={i} credit={c} labels={bioLabels(t)} />)}</div>
            </section>

            <section id="corrections" className={styles.log} aria-labelledby="log-h">
              <h2 id="log-h" className="visually-hidden">{t("article.corrections")}</h2>
              {corrections.length === 0 ? (
                <p>{t("article.correctionsNone")}</p>
              ) : (
                <>
                  <p><strong>{t("article.corrections")}</strong></p>
                  <ul>{corrections.map((c) => <li key={c._id}><time dateTime={isoDate(c.date)}>{formatDate(c.date)}</time>: {c.text}{c.version && <> · Version {c.version}</>}{c.amendment === "material" && " · Material amendment"}{c.editor && <> · {c.editor}</>}</li>)}</ul>
                </>
              )}
            </section>
            <CreativeCredits credits={a.creativeCredits} />
          </div>
        </div>
      </div>

      {a.related.length > 0 && (
        <section className={styles.related} aria-labelledby="related-h" data-print="hide">
          <h2 id="related-h" className={styles.sectionHead}>{t("article.related")}</h2>
          <div className={styles.cards}>
            {a.related.map((r) => <ArticleCard key={r.id} article={r} labels={cardLabels(t, { label: r.label, minutes: r.minutes })} />)}
          </div>
        </section>
      )}

      <div className={styles.cta} data-print="hide">
        <NewsletterBlock heading={t("newsletter.heading")} text={t("newsletter.text")} label={t("newsletter.subscribe")} />
      </div>
      <p className="visually-hidden">{joinMeta([a.title, names])}</p>
    </article>
  );
}
