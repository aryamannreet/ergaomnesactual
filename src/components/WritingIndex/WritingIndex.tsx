"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Chip } from "../Button/Controls";
import { ArticleCard } from "../ArticleCard/ArticleCard";
import { matchesWriting, parseWritingQuery, writingQueryString, type WritingQuery } from "../../lib/content/logic";
import type { ArticleItem, PaperItem } from "../../lib/content/repo";
import { formatDate } from "../../lib/format";
import styles from "./WritingIndex.module.css";

export type WritingLabels = {
  tabsLabel: string; articles: string; papers: string; all: string; searchLabel: string; searchPlaceholder: string;
  filterLabel: string; resultsOne: string; resultsMany: string; noResults: string; clear: string; minutes: string;
  anonymous: string; read: string; pdf: string; paperIn: string; submitted: string; version: string; reviewersAssigned: string;
  words: string; reviewers: string; pipelineTitle: string; pipelineText: string; underReview: string; published: string;
  tag: Record<string, string>;
};
export type WritingSection = { slug: string; name: string };

/** Query lives in the URL (tab, section, q) so a filtered view can be shared. Everything is filtered in the browser from the lists sent by the server. */
export function WritingIndex({ articles, papers, sections, labels, fixedTab }: { articles: ArticleItem[]; papers: PaperItem[]; sections: WritingSection[]; labels: WritingLabels; fixedTab?: WritingQuery["tab"] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = useMemo(() => {
    const parsed = parseWritingQuery(new URLSearchParams(params.toString()));
    return fixedTab ? { ...parsed, tab: fixedTab } : parsed;
  }, [params, fixedTab]);
  const [text, setText] = useState(query.q);
  // Keep the box in step when the address changes (back button, clear filters): adjust during render, not in an effect.
  const [seenQ, setSeenQ] = useState(query.q);
  if (seenQ !== query.q) { setSeenQ(query.q); setText(query.q); }

  const go = (next: WritingQuery) => router.replace(`${fixedTab ? `/publications/${next.tab}` : pathname}${writingQueryString(fixedTab ? { ...next, tab: "articles" } : next)}`, { scroll: false });
  useEffect(() => {
    if (text === query.q) return;
    const id = window.setTimeout(() => go({ ...query, q: text }), 250);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const shownArticles = articles.filter((a) => matchesWriting({ title: a.title, lede: a.lede, sectionSlug: a.section?.slug, extra: [a.section?.name ?? "", ...a.credits.map((c) => (c.kind === "person" ? c.person.displayName : ""))] }, query));
  const shownPapers = papers.filter((p) => matchesWriting({ title: p.title, lede: p.abstract, sectionSlug: p.section?.slug, extra: [...p.keywords, p.section?.name ?? "", ...p.credits.map((c) => (c.kind === "person" ? c.person.displayName : ""))] }, query));
  const count = query.tab === "articles" ? shownArticles.length : shownPapers.length;

  const toggleSection = (slug: string | null) => {
    if (!slug) return go({ ...query, section: [] });
    const has = query.section.includes(slug);
    go({ ...query, section: has ? query.section.filter((s) => s !== slug) : [...query.section, slug] });
  };

  return (
    <div>
      <div className={styles.tabs} role="tablist" aria-label={labels.tabsLabel}>
        {(["articles", "papers"] as const).map((tab) => (
          <button key={tab} id={`tab-${tab}`} role="tab" type="button" className={styles.tab} aria-selected={query.tab === tab} aria-controls="writing-panel" onClick={() => go({ ...query, tab })}>
            {labels[tab]}<small>{tab === "articles" ? articles.length : papers.length}</small>
          </button>
        ))}
      </div>

      <div className={styles.bar}>
        <div className={styles.chips} role="group" aria-label={labels.filterLabel}>
          <Chip pressed={query.section.length === 0} onClick={() => toggleSection(null)}>{labels.all}</Chip>
          {sections.map((s) => <Chip key={s.slug} pressed={query.section.includes(s.slug)} onClick={() => toggleSection(s.slug)}>{s.name}</Chip>)}
        </div>
        <div className={styles.search}>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={labels.searchPlaceholder} aria-label={labels.searchLabel} maxLength={100} />
        </div>
      </div>

      <p className={styles.count} role="status" aria-live="polite">{(count === 1 ? labels.resultsOne : labels.resultsMany).replace("{n}", String(count))}</p>

      <div id="writing-panel" role="tabpanel" aria-labelledby={`tab-${query.tab}`}>
        {count === 0 && (
          <div className={styles.empty}>
            <p>{labels.noResults}</p>
            <button type="button" className={styles.clear} onClick={() => { setText(""); go({ tab: query.tab, section: [], q: "" }); }}>{labels.clear}</button>
          </div>
        )}

        {query.tab === "articles" && count > 0 && (
          <div className={styles.grid}>
            {shownArticles.map((a) => <ArticleCard key={a.id} article={a} labels={{ label: labels.tag[a.label], minutes: labels.minutes.replace("{n}", String(a.minutes)), anonymous: labels.anonymous }} />)}
          </div>
        )}

        {query.tab === "papers" && count > 0 && (
          <ol className={styles.papers}>
            {shownPapers.map((p) => (
              <li key={p.id} className={styles.paper}>
                <div className={styles.num} aria-hidden="true">{p.number}</div>
                <div>
                  <p className={styles.kicker}>{labels.paperIn.replace("{section}", p.section?.name ?? "")}</p>
                  <h3 className={styles.pTitle}>{p.published ? <Link href={p.href}>{p.title}</Link> : p.title}</h3>
                  <p className={styles.names}>{p.credits.map((c) => (c.kind === "person" ? c.person.displayName : labels.anonymous)).join(", ")}</p>
                  <p className={styles.abs}>{p.abstract}</p>
                  {p.keywords.length > 0 && <ul className={styles.kw}>{p.keywords.map((k) => <li key={k}>{k}</li>)}</ul>}
                </div>
                <div className={styles.side}>
                  <span className={`${styles.status} ${p.published ? styles.pub : styles.rev}`}>{p.published ? labels.published : labels.underReview}</span>
                  <p className={styles.sideMeta}>
                    {p.published
                      ? <>{formatDate(p.publishedAt)} / v{p.versionNumber}{p.words != null && <><br />{labels.words.replace("{n}", p.words.toLocaleString("en-US"))} / {labels.reviewers.replace("{n}", String(p.reviewerCount))}</>}</>
                      : <>{labels.submitted.replace("{date}", formatDate(p.submittedAt))}</>}
                  </p>
                  {p.published && <Link className={styles.lnk} href={p.href}>{labels.read}</Link>}
                  {p.published && p.pdfUrl && <a className={styles.lnk} href={p.pdfUrl} rel="noopener noreferrer">{labels.pdf}</a>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <aside className={styles.pipe}>
        <h2 className={styles.pipeTitle}>{labels.pipelineTitle}</h2>
        <p>{labels.pipelineText}</p>
      </aside>
    </div>
  );
}
