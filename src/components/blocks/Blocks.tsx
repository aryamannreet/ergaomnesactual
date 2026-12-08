import type { ReactNode } from "react";
import { getArticles, getGalleryStrip, getPeople } from "../../lib/content/repo";
import { embedAllowed } from "../../lib/embed-hosts";
import { imageRaw, parseBody, NOTICE_KINDS, type BlockRaw } from "../../lib/content/types";
import { safeHref } from "../../lib/safe/href";
import type { TextFn } from "../../lib/text/site-text";
import { Button } from "../Button/Button";
import { ArticleCard } from "../ArticleCard/ArticleCard";
import { cardLabels, noticeParagraphs } from "../ArticlePage/ArticlePage";
import { Figure, TreatedImage } from "../ImageTreatment/TreatedImage";
import { NewsletterBlock } from "../NewsletterBlock/NewsletterBlock";
import { Notice, type NoticeKind } from "../Notice/Notice";
import { PortableBody } from "../PortableBody/PortableBody";
import { PullQuote } from "../PullQuote/PullQuote";
import { Tag } from "../Tag/Tag";
import { AuthorBio } from "../AuthorBio/AuthorBio";
import styles from "./Blocks.module.css";

const NOTICE_KEY = { correction: "notice.correction", "editors-note": "notice.editorsNote", disclosure: "notice.disclosure", disclaimer: "notice.disclaimer" } as const;
const isNoticeKind = (k: string | undefined): k is NoticeKind => !!k && (NOTICE_KINDS as readonly string[]).includes(k);

async function Block({ b, t, heroIsH1 }: { b: BlockRaw; t: TextFn; heroIsH1: boolean }): Promise<ReactNode> {
  switch (b._type) {
    case "hero": {
      const H = heroIsH1 ? "h1" : "h2";
      const href = b.href ? safeHref(b.href) : null;
      return (
        <section className={styles.hero}>
          {b.eyebrow && <Tag kind="guide">{b.eyebrow}</Tag>}
          {b.heading && <H className={styles.heroTitle}>{b.heading}</H>}
          {b.lede && <p className={styles.heroLede}>{b.lede}</p>}
          {b.label && href && href !== "#" && <div><Button href={href} kind="accent" size="l" arrow>{b.label}</Button></div>}
        </section>
      );
    }
    case "richText":
      return (
        <section className={styles.prose}>
          {b.heading && <h2 className={styles.h2}>{b.heading}</h2>}
          <PortableBody body={parseBody(b.body)} />
        </section>
      );
    case "imageBlock": {
      const img = imageRaw.safeParse({ url: b.imageUrl, w: b.imageW, h: b.imageH, alt: b.alt, credit: b.credit, treatment: b.treatment });
      if (!img.success) return null;
      return <div className={styles.figure}><Figure image={img.data} ratio="hero" />{b.caption && <p className={styles.caption}>{b.caption}</p>}</div>;
    }
    case "pullQuote":
      return b.quote ? <div className={styles.prose}><PullQuote quote={b.quote} highlight={b.highlight} attribution={b.attribution} /></div> : null;
    case "columns":
      return (
        <section className={styles.columns}>
          <div><PortableBody body={parseBody(b.left)} /></div>
          <div><PortableBody body={parseBody(b.right)} /></div>
        </section>
      );
    case "faq":
      return (
        <section className={styles.prose}>
          {b.heading && <h2 className={styles.h2}>{b.heading}</h2>}
          <div className={styles.faq}>
            {b.items.map((it) => (
              <details key={it._key} className={styles.faqItem}>
                <summary>{it.question}</summary>
                <div><PortableBody body={parseBody(it.answer)} /></div>
              </details>
            ))}
          </div>
        </section>
      );
    case "teamList": {
      const tiers = b.tiers.length ? b.tiers : ["core", "editor"];
      const people = (await getPeople()).filter((p) => tiers.includes(p.tier)).sort((a, c) => a.sortOrder - c.sortOrder);
      if (!people.length) return null;
      return (
        <section>
          {b.heading && <h2 className={styles.h2}>{b.heading}</h2>}
          <div className={styles.stack}>{people.map((p) => <AuthorBio key={p._id} credit={{ kind: "person", person: p, mode: p.kind }} labels={{ anonymous: t("credit.anonymous"), allPieces: t("author.allPieces"), contributor: t("author.contributor") }} />)}</div>
        </section>
      );
    }
    case "articleList": {
      const all = await getArticles();
      const count = Math.min(Math.max(b.count ?? 3, 1), 12);
      const picked = b.mode === "manual" ? b.manualIds.map((id) => all.find((a) => a.id === id)).filter((a) => !!a)
        : b.mode === "section" ? all.filter((a) => a.section?.slug === b.sectionSlug) : all;
      const items = picked.slice(0, count);
      if (!items.length) return null;
      return (
        <section>
          {b.heading && <h2 className={styles.h2}>{b.heading}</h2>}
          <div className={styles.grid}>{items.map((a) => <ArticleCard key={a.id} article={a} labels={cardLabels(t, a)} />)}</div>
        </section>
      );
    }
    case "galleryStrip": {
      const items = await getGalleryStrip(Math.min(Math.max(b.count ?? 4, 1), 8));
      if (!items.length) return null;
      return (
        <section>
          {b.heading && <h2 className={styles.h2}>{b.heading}</h2>}
          <ul className={styles.strip}>{items.map((g) => <li key={g._id}><TreatedImage image={g.image} ratio="square" sizes="25vw" /><p className={styles.caption}>{g.credit}</p></li>)}</ul>
        </section>
      );
    }
    case "newsletter":
      return <NewsletterBlock heading={b.heading ?? t("newsletter.heading")} text={b.text ?? t("newsletter.text")} label={b.label ?? t("newsletter.subscribe")} />;
    case "callToAction": {
      const href = b.href ? safeHref(b.href) : "#";
      if (!b.heading || href === "#") return null;
      return <NewsletterBlock heading={b.heading} text={b.text} label={b.label ?? ""} href={href} />;
    }
    case "tableBlock":
      if (!b.rows.length) return null;
      return (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            {b.caption && <caption>{b.caption}</caption>}
            {b.header.length > 0 && <thead><tr>{b.header.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>}
            <tbody>{b.rows.map((r, i) => <tr key={i}>{r.cells.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case "embed":
      if (!b.embedUrl || !b.embedTitle || !embedAllowed(b.embedUrl)) return null;
      return (
        <figure className={styles.embed}>
          <div className={styles.frame}>
            <iframe src={b.embedUrl} title={b.embedTitle} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-presentation" />
          </div>
          {b.caption && <figcaption className={styles.caption}>{b.caption}</figcaption>}
        </figure>
      );
    case "noticeBlock": {
      const kind: NoticeKind = isNoticeKind(b.kind) ? b.kind : "editors-note";
      return <div className={styles.prose}><Notice kind={kind} label={t(NOTICE_KEY[kind])} date={b.date}>{noticeParagraphs(b.text ?? "").map((p, i) => <p key={i}>{p}</p>)}</Notice></div>;
    }
    case "divider":
      return <hr className={styles.divider} aria-label={b.label || undefined} />;
  }
}

/** Renders a custom page's blocks in order. Unknown or malformed blocks were already dropped by the repo layer. */
export async function Blocks({ blocks, t, heroIsH1 }: { blocks: BlockRaw[]; t: TextFn; heroIsH1: boolean }) {
  return (
    <div className={styles.blocks}>
      {await Promise.all(blocks.map(async (b, i) => <div key={b._key}>{await Block({ b, t, heroIsH1: heroIsH1 && i === 0 })}</div>))}
    </div>
  );
}
