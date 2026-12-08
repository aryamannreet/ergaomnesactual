"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./Marginalia.module.css";

/**
 * A gloss in the margin. Wide screens show it beside its paragraph; under 1000px the margin is gone and
 * the note becomes an expander under the paragraph. The state is local, and a link to the note's id
 * (the lettered term in the text) opens it.
 */
export function MarginNote({ id, linkKey, summary, children }: { id: string; linkKey: string; summary: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = () => { if (window.location.hash === `#${id}`) setOpen(true); };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [id]);
  return (
    <aside id={id} className={styles.note} data-linkkey={linkKey} data-open={open} tabIndex={-1}>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)}>
        {summary}
      </button>
      <div id={`${id}-body`} className={styles.noteBody}>{children}</div>
    </aside>
  );
}
