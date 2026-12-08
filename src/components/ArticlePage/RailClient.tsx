"use client";

import { useEffect, useState } from "react";
import styles from "./ArticlePage.module.css";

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

/** Cite copies a plain-text citation; Copy link copies the address; Print opens the print dialog. */
export function RailActions({ title, citeLabel, copyLabel, printLabel, copiedLabel, citeText }: { title: string; citeLabel: string; copyLabel: string; printLabel: string; copiedLabel: string; citeText: string }) {
  const [note, setNote] = useState("");
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNote(copiedLabel);
      window.setTimeout(() => setNote(""), 2500);
    } catch {
      setNote("");
    }
  };
  return (
    <div>
      <h2 className={styles.railHead}>{title}</h2>
      <button type="button" className={styles.railButton} onClick={() => copy(citeText)}>{citeLabel}</button>
      <button type="button" className={styles.railButton} onClick={() => copy(window.location.href.split("#")[0])}>{copyLabel}</button>
      <button type="button" className={styles.railButton} onClick={() => window.print()}>{printLabel}</button>
      <p className={styles.railNote} role="status" aria-live="polite">{note}</p>
    </div>
  );
}
