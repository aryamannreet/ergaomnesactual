"use client";

import { useEffect, useState } from "react";
import styles from "./ArticlePage.module.css";
import { CiteMenu, ShareButton, useNote, type CiteData, type UseItLabels } from "./UseIt";

/** Contents list in the rail. The section being read gets the yellow mark fill. */
export function RailContents({ title, items }: { title: string; items: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        const first = items.find((i) => visible.has(i.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "0px 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label={title}>
      <h2 className={styles.railHead}>{title}</h2>
      <ol className={styles.railList}>
        {items.map((i, n) => (
          <li key={i.id} data-current={current === i.id || undefined}>
            <a href={`#${i.id}`} aria-current={current === i.id ? "location" : undefined}>{String(n + 1).padStart(2, "0")} {i.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Use it: Cite (a menu of text, BibTeX and RIS), Share (share sheet, or copy link) and Print. */
export function RailActions({ title, labels, cite, url, shareTitle }: { title: string; labels: UseItLabels; cite: CiteData; url: string; shareTitle: string }) {
  const [note, setNote] = useNote();
  return (
    <div data-print="hide">
      <h2 className={styles.railHead}>{title}</h2>
      <CiteMenu cite={cite} labels={labels} onNote={setNote} classes={{ wrap: styles.citeWrap, button: styles.railButton, menu: styles.citeMenu, item: styles.citeItem }} />
      <ShareButton url={url} title={shareTitle} labels={labels} className={styles.railButton} onNote={setNote} />
      <button type="button" className={styles.railButton} onClick={() => window.print()}>{labels.print}</button>
      <p className={styles.railNote} role="status" aria-live="polite">{note}</p>
    </div>
  );
}
