import Link from "next/link";
import type { ReactNode } from "react";
import { Notice, type NoticeKind } from "../Notice/Notice";
import { PullQuote } from "../PullQuote/PullQuote";
import { Tag } from "../Tag/Tag";
import {
  getInstrument, groupHref, instrumentHref, neighbours,
  type Block, type Instrument, type InstrumentArticle, type InstrumentPart, type InstrumentStatus,
} from "../../lib/institution/registry";
import { groupKind, groupTitle, statusLabel, statusNotice } from "../../lib/institution/labels";
import type { TextFn } from "../../lib/text/site-text";
import { RailActions } from "../ArticlePage/RailClient";
import { shareLabels } from "../ArticlePage/shareLabels";
import { toBibtex, toPlain, toRis } from "../../lib/content/cite-export";
import { absoluteUrl } from "../../lib/site-url";
import styles from "./Institution.module.css";

const NOTICE_KIND: Record<InstrumentStatus, NoticeKind> = {
  adopted: "disclosure", pending: "editors-note", "pending-legal": "disclaimer", "draft-legal": "disclaimer", "in-preparation": "editors-note",
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const partId = (p: InstrumentPart) => `part-${p.num ?? slug(p.title ?? "")}`.toLowerCase();
const articleId = (a: InstrumentArticle) => `article-${a.num ?? slug(a.title)}`.toLowerCase();

/** Square-bracketed text is a blank still to be filled in. It is shown on a slab so nobody mistakes it for final wording. */
function Text({ children }: { children: string }) {
  const bits = children.split(/(\[[^\]]+\])/g);
  return <>{bits.map((b, i) => (b.startsWith("[") && b.endsWith("]") ? <span key={i} className={styles.blank}>{b}</span> : b))}</>;
}

export function StatusChip({ status, label }: { status: InstrumentStatus; label: string }) {
  return <span className={`${styles.chip} ${styles[`chip_${status}`]}`}>{label}</span>;
}

function Blocks({ blocks, t }: { blocks: Block[]; t: TextFn }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.k) {
          case "p": return <p key={i} className={styles.p}><Text>{b.text}</Text></p>;
          case "h": return <h4 key={i} className={styles.sub}>{b.n && <span className={styles.subNum}>{b.n}</span>}{b.text}</h4>;
          case "ul": return <ul key={i} className={styles.ul}>{b.items.map((it, j) => <li key={j}><Text>{it}</Text></li>)}</ul>;
          case "ol":
            return (
              <ol key={i} className={styles.clauses}>
                {b.items.map((it, j) => (
                  <li key={j} value={it.n ? Number(it.n) : undefined}>
                    <Text>{it.text}</Text>
                    {it.sub && <ul className={styles.ul}>{it.sub.map((s, k) => <li key={k}><Text>{s}</Text></li>)}</ul>}
                  </li>
                ))}
              </ol>
            );
          case "sign":
            return (
              <div key={i} className={styles.sign}>
                {b.lines.map((l, j) => (
                  <div key={j} className={styles.signLine}>
                    <span className={styles.signRule} role="img" aria-label={t("institution.sign.line")} />
                    <span className={styles.signLabel}>{l}</span>
                  </div>
                ))}
              </div>
            );
        }
      })}
    </>
  );
}

function MetaBox({ doc, t }: { doc: Instrument; t: TextFn }) {
  const rows: [string, ReactNode][] = [
    [t("institution.meta.reference"), doc.ref],
    [t("institution.meta.revision"), doc.revision],
    [t("institution.meta.status"), <StatusChip key="s" status={doc.status} label={statusLabel(t, doc.status)} />],
  ];
  if (doc.authority) rows.push([t("institution.meta.authority"), doc.authority]);
  rows.push([t("institution.meta.classification"), t("institution.meta.classificationValue")]);
  if (doc.adoption) rows.push([t("institution.meta.adoption"), doc.adoption.date]);
  if (doc.effectiveDate) rows.push([t("institution.meta.effective"), <Text key="e">{doc.effectiveDate}</Text>]);
  if (doc.publisher) rows.push([t("institution.meta.publisher"), <Text key="p">{doc.publisher}</Text>]);
  if (doc.licence) rows.push([t("institution.meta.licence"), doc.licence]);
  return (
    <dl className={styles.meta}>
      {rows.map(([k, v]) => (
        <div key={k} className={styles.metaRow}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * One institutional instrument, set as the most severe page on the site: ink part bands, numbered articles, a status
 * notice that says plainly whether the text is adopted, pending or still a draft. The wording is the instrument's own.
 */
export function InstrumentPage({ doc, t, siteName }: { doc: Instrument; t: TextFn; siteName: string }) {
  const { prev, next } = neighbours(doc.slug);
  const related = doc.related.map((s) => getInstrument(s)).filter((x): x is Instrument => !!x);
  const when = new Date(doc.effectiveDate ?? "");
  const citeInput = {
    slug: doc.slug, title: `${doc.ref} ${doc.title} (revision ${doc.revision})`, authors: [siteName],
    year: Number.isNaN(when.getTime()) ? "n.d." : String(when.getUTCFullYear()), siteName, url: absoluteUrl(instrumentHref(doc.slug)),
  };
  const citeData = { plain: toPlain(citeInput), bibtex: toBibtex(citeInput), ris: toRis(citeInput), fileBase: `erga-omnes-${doc.slug}` };
  const explicitParts = doc.content.parts.some((p) => p.title);
  const toc = explicitParts
    ? doc.content.parts.map((p) => ({ id: partId(p), mark: p.num ?? "", label: p.title ?? "" }))
    : doc.content.parts.flatMap((p) => p.articles.map((a) => ({ id: articleId(a), mark: a.num ?? "", label: a.title })));
  const numeral = doc.numbering === "numeral";
  const labelOf = (a: InstrumentArticle) => (numeral ? a.num ?? "" : a.num ? t("institution.article", { n: a.num }) : t("institution.articleUnnumbered"));
  const intro = doc.content.intro;

  return (
    <article className={`page ${styles.doc}`}>
      <nav className={styles.crumb} aria-label={t("article.breadcrumb")}>
        <Link href="/institution">{t("institution.tag")}</Link>
        <span aria-hidden="true"> / </span>
        <Link href={groupHref(doc.group)}>{groupTitle(t, doc.group)}</Link>
      </nav>

      <header className={styles.head}>
        <Tag kind="guide">{groupKind(t, doc.group)}</Tag>
        <p className={styles.ref}>{doc.ref}</p>
        <h1 className={`${styles.title} ${doc.title.length > 32 ? styles.titleLong : ""}`}>{doc.title}</h1>
        <p className={styles.lede}>{doc.summary}</p>
        <MetaBox doc={doc} t={t} />
        <Notice kind={NOTICE_KIND[doc.status]} label={t("institution.notice.label")}>
          <p>{statusNotice(t, doc.status, doc.revision)}</p>
        </Notice>
        {doc.quote && <PullQuote quote={doc.quote.text} highlight={doc.quote.highlight} />}
      </header>

      <div className={styles.layout}>
        <aside className={styles.rail}>
          <nav aria-label={t("institution.contentsRegion")}>
            <p className={styles.railTitle}>{t("institution.contents")}</p>
            <ol className={styles.railList}>
              {toc.map((i) => (
                <li key={i.id}><a href={`#${i.id}`}>{i.mark && <span>{explicitParts ? t("institution.part", { n: i.mark }) : i.mark}</span>}{i.label}</a></li>
              ))}
            </ol>
          </nav>
          <RailActions title={t("article.useIt")} labels={shareLabels(t)} cite={citeData} url={citeInput.url} shareTitle={`${doc.ref} ${doc.title}`} />
        </aside>

        <div className={styles.body}>
          {intro.length > 0 && (
            <section className={doc.introKind === "particulars" ? styles.particulars : styles.preamble} aria-labelledby="intro-h">
              <h2 id="intro-h" className={styles.introHead}>{doc.introKind === "particulars" ? t("institution.particulars") : t("institution.preamble")}</h2>
              <Blocks blocks={intro} t={t} />
            </section>
          )}

          {doc.content.parts.map((part) => (
            <div key={partId(part)} className={styles.part}>
              {part.title && (
                <header id={partId(part)} className={styles.partHead}>
                  <p className={styles.partNum}>{t("institution.part", { n: part.num ?? "" })}</p>
                  <h2 className={styles.partTitle}>{part.title}</h2>
                </header>
              )}
              {part.articles.map((a) => (
                <section key={articleId(a)} id={articleId(a)} className={styles.article} aria-labelledby={`${articleId(a)}-h`}>
                  <header className={styles.artHead}>
                    <p className={styles.artNum}>{labelOf(a)}</p>
                    <h3 id={`${articleId(a)}-h`} className={styles.artTitle}>{a.title}</h3>
                  </header>
                  <Blocks blocks={a.blocks} t={t} />
                </section>
              ))}
            </div>
          ))}

          {doc.adoption && (
            <section className={styles.adoption} aria-labelledby="adoption-h">
              <h2 id="adoption-h" className={styles.introHead}>{t("institution.adoption.heading")}</h2>
              <dl className={styles.meta}>
                <div className={styles.metaRow}><dt>{t("institution.adoption.by")}</dt><dd>{doc.adoption.by}</dd></div>
                <div className={styles.metaRow}><dt>{t("institution.adoption.date")}</dt><dd>{doc.adoption.date}</dd></div>
                <div className={styles.metaRow}><dt>{t("institution.adoption.revision")}</dt><dd>{doc.adoption.revision}</dd></div>
              </dl>
            </section>
          )}

          <section className={styles.history} aria-labelledby="history-h">
            <h2 id="history-h" className={styles.introHead}>{t("institution.history.heading")}</h2>
            <p className={styles.p}>{t("institution.history.text", { revision: doc.revision })}</p>
          </section>
        </div>
      </div>

      <footer className={styles.foot}>
        {related.length > 0 && (
          <section aria-labelledby="related-h">
            <h2 id="related-h" className={styles.footHead}>{t("institution.related.heading")}</h2>
            <ul className={styles.relatedList}>
              {related.map((r) => (
                <li key={r.slug}><Link href={instrumentHref(r.slug)}><span>{r.ref}</span>{r.title}</Link></li>
              ))}
            </ul>
          </section>
        )}
        <nav className={styles.pager} aria-label={t("institution.nav.region")}>
          {prev ? <Link href={instrumentHref(prev.slug)} rel="prev"><span>← {t("institution.nav.prev")}</span>{prev.title}</Link> : <span />}
          {next ? <Link href={instrumentHref(next.slug)} rel="next" className={styles.pagerNext}><span>{t("institution.nav.next")} →</span>{next.title}</Link> : <span />}
        </nav>
        <p className={styles.back}><Link href="/institution">{t("institution.nav.all")}</Link></p>
      </footer>
    </article>
  );
}
