"use client";

import { useState, useSyncExternalStore } from "react";
import { CiteExport } from "../../PaperPage/CiteExport";
import styles from "./Media.module.css";

/** Copy link, native share where the browser has it, and BibTeX/RIS downloads (the existing CiteExport component). */
export function ShareCite({ url, title, bibtex, ris, fileBase }: { url: string; title: string; bibtex: string; ris: string; fileBase: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(() => () => undefined, () => typeof navigator.share === "function", () => false);
  return (
    <>
      <button type="button" className={styles.btn} onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard may be blocked */ } }}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      {canShare && <button type="button" className={styles.btn} onClick={() => { void navigator.share({ title, url }).catch(() => undefined); }}>Share</button>}
      <CiteExport bibtex={bibtex} ris={ris} bibLabel="Cite: BibTeX" risLabel="Cite: RIS" fileBase={fileBase} />
      <span className="visually-hidden" role="status">{copied ? "Link copied to clipboard" : ""}</span>
    </>
  );
}
