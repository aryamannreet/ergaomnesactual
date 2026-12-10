import Link from "next/link";
import { InstrumentLinks } from "../../components/Institution/InstrumentLinks";
import type { PaperView } from "../../lib/content/repo";
import { headingsOf } from "../../lib/content/logic";
import { toBibtex, toPlain, toRis } from "../../lib/content/cite-export";
import { creditLine, formatDate, formatDateLong, isoDate } from "../../lib/format";
import { creditNames } from "../../lib/seo/credit";
import { absoluteUrl, } from "../../lib/site-url";
import { safeHref } from "../../lib/safe/href";
import type { TextFn } from "../../lib/text/site-text";
import type { SiteTextKey } from "../../lib/text/defaults";
import { bioLabels, citationLabels, noticeParagraphs } from "../ArticlePage/ArticlePage";
import { RailContents } from "../ArticlePage/RailClient";
import { AuthorBio, Byline } from "../AuthorBio/AuthorBio";
import { CreativeCredits } from "../Branch/Directory";
import { BRANCH_LABEL } from "../../lib/content/branch";
import { Citations } from "../Citations/Citations";
import { MarginSync } from "../Marginalia/MarginSync";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { Notice, type NoticeKind } from "../Notice/Notice";
import { PortableBody } from "../PortableBody/PortableBody";
import { Tag } from "../Tag/Tag";
import { CiteExport } from "./CiteExport";
import styles from "./PaperPage.module.css";

const STEP_KEY: Record<string, SiteTextKey> = {
  submitted: "paper.step.submitted", "under-review": "paper.step.underReview", revised: "paper.step.revised", published: "paper.step.published",
};
const NOTICE_KEY: Record<NoticeKind, SiteTextKey> = {
  correction: "notice.correction", "editors-note": "notice.editorsNote", disclosure: "notice.disclosure", disclaimer: "notice.disclaimer",
};

export function PaperPage({ paper: p, siteName, t }: { paper: PaperView; siteName: string; t: TextFn }) {
  const url = absoluteUrl(p.href);
  const names = creditNames(p.credits, t("credit.anonymous"));
  const when = p.publishedAt ?? p.submittedAt;
  const year = when ? String(new Date(when).getUTCFullYear()) : "n.d.";
  const cite = { slug: p.slug, title: p.title, authors: names, year, siteName, url, doi: p.doi, abstract: p.abstract };
  const headings = headingsOf(p.body).filter((h) => h.level === 2);
  const pdf = p.pdfUrl ? safeHref(p.pdfUrl) : null;
  const rail = [
    { id: "abstract", label: t("paper.abstract") },
    ...headings.map((h) => ({ id: h.id, label: h.text })),
    ...(p.citations.length ? [{ id: "the-record", label: t("record.title") }] : []),
    { id: "reviews", label: t("paper.reviewsAndVersions") },
  ];
  // The trail shows the steps actually taken, plus the next ones as empty slots.
  const order = ["submitted", "under-review", "revised", "published"];
  const reached = new Set(p.trail.map((s) => s.step));
  if (p.published) reached.add("published");
  const steps = order.filter((s) => reached.has(s) || s === "submitted" || s === "under-review" || s === "published");

  return (
    <article className={`page ${styles.page}`}>
      <nav aria-label={t("article.breadcrumb")} className={styles.crumb}>
        <Link href={p.branch === "originals" ? "/originals" : "/publications/papers"}>{BRANCH_LABEL[p.branch]}</Link>
        {p.section && <> / {p.section.name}</>}
      </nav>

      <header className={styles.head}>
        <Tag kind="analysis">{t("paper.tag")}</Tag>
        <h1 className={styles.title}>{p.title}</h1>
        <Byline credits={p.credits} date={p.publishedAt} labels={bioLabels(t)} />
      </header>

      <ol className={styles.trail} aria-label={t("paper.statusLabel")}>
        {steps.map((s) => {
          const entry = p.trail.find((x) => x.step === s);
          const done = reached.has(s) && s !== p.currentStep;
          const now = s === p.currentStep;
          const date = s === "published" ? p.publishedAt : entry?.date;
          return (
            <li key={s} className={`${styles.step} ${done ? styles.done : ""} ${now ? styles.now : ""}`} aria-current={now ? "step" : undefined}>
              <div className={styles.k}>{t(STEP_KEY[s])}</div>
              <div className={styles.d}>{[entry?.note, date ? formatDate(date) : t("paper.pending")].filter(Boolean).join(" / ")}</div>
            </li>
          );
        })}
      </ol>

      <div className={styles.layout}>
        <aside className={styles.rail}>
          <div className={styles.railSticky}>
            <RailContents title={t("paper.contents")} items={rail} />
            {pdf && <a className={`${styles.btn} ${styles.accent}`} href={pdf}>{t("paper.downloadPdf")}</a>}
            <CiteExport bibtex={toBibtex(cite)} ris={toRis(cite)} bibLabel={t("paper.citeBibtex")} risLabel={t("paper.citeRis")} fileBase={`erga-omnes-${p.slug}`} />
          </div>
        </aside>

        <div className={styles.content}>
          <section id="abstract" className={styles.abstract} aria-labelledby="abstract-h">
            <h2 id="abstract-h" className={styles.k}>{t("paper.abstract")}</h2>
            <p>{p.abstract}</p>
            {p.keywords.length > 0 && <ul className={styles.kw} aria-label={t("paper.keywords")}>{p.keywords.map((k) => <li key={k}>{k}</li>)}</ul>}
          </section>

          <MarginSync />
          <PortableBody body={p.body} analysis={p.analysis} labels={{ gloss: t("margin.gloss"), inTheGlossary: t("margin.inTheGlossary") }} />

          <div className={styles.single}>
            <Citations citations={p.citations} labels={citationLabels(t, p.citations.length)} />
            <CreativeCredits credits={p.creativeCredits} />

            <section id="reviews" className={styles.section} aria-labelledby="reviews-h">
              <h2 id="reviews-h" className={styles.sectionHead}>{t("paper.reviewsAndVersions")}</h2>

              <h3 className={styles.panelHead}>{t("paper.record")}</h3>
              <dl className={styles.meta}>
                <div><dt>{t("paper.version")}</dt><dd>v{p.versionNumber}</dd></div>
                {p.words != null && <div><dt>{t("paper.words")}</dt><dd>{p.words.toLocaleString("en-US")}</dd></div>}
                <div><dt>{t("paper.reviewers")}</dt><dd>{p.reviewerCount}</dd></div>
                <div><dt>{t("paper.licence")}</dt><dd>{p.licence ?? t("paper.licenceDefault")}</dd></div>
                <div><dt>DOI</dt><dd>{p.doi ?? t("paper.doiPending")}</dd></div>
              </dl>

              <h3 className={styles.panelHead}>{t("paper.citeThis")}</h3>
              <pre className={styles.pre}>{toPlain({ ...cite, authors: [creditLine(p.credits, t("credit.anonymous"))] })}</pre>

              <h3 className={styles.panelHead}>{t("paper.versions")}</h3>
              <ul className={styles.ver}>
                {p.versions.map((v) => (
                  <li key={v.number}><b>v{v.number}</b> {v.date && <time dateTime={isoDate(v.date)}>{formatDate(v.date)}</time>}{v.changeNote && <> / {v.changeNote}</>}</li>
                ))}
              </ul>

              <h3 className={styles.panelHead}>{t("paper.reviewedBy")}</h3>
              <div className={styles.rv}>
                {p.reviewers.length ? (
                  <p>{p.reviewers.map((r) => r.name).join(", ")}. {t("paper.reviewNote")}</p>
                ) : (
                  <p>{t("paper.noReviewers")}</p>
                )}
                {p.reviewers.filter((r) => r.comments).map((r) => <blockquote key={r.name}><b>{r.name}</b>: {r.comments}</blockquote>)}
              </div>
              {p.notices.map((n) => (
                <div key={n._id} className={styles.noticeGap}>
                  <Notice kind={n.kind} label={t(NOTICE_KEY[n.kind])} date={n.date}>
                    {noticeParagraphs(n.text).map((x, i) => <p key={i}>{x}</p>)}
                    {(n.version || n.amendment === "material" || n.editor) && <p className="t-label">{[n.version && `Version ${n.version}`, n.amendment === "material" && "Material amendment", n.editor].filter(Boolean).join(" / ")}</p>}
                  </Notice>
                </div>
              ))}
            </section>

            <InstrumentLinks slugs={["publication", "ethics"]} heading={t("institution.links.paper.heading")} text={t("institution.links.paper.text")} />

            <section className={styles.section} aria-labelledby="pauthor-h">
              <h2 id="pauthor-h" className={styles.sectionHead}>{t("article.about")}</h2>
              <div className={styles.stackGap}>{p.credits.map((c, i) => <AuthorBio key={i} credit={c} labels={bioLabels(t)} />)}</div>
            </section>
          </div>
        </div>
      </div>

      <div className={styles.cta}>
        <NewsletterBlock heading={t("newsletter.heading")} text={t("newsletter.text")} label={t("newsletter.subscribe")} />
      </div>
      <p className="visually-hidden">{formatDateLong(p.publishedAt)}</p>
    </article>
  );
}
