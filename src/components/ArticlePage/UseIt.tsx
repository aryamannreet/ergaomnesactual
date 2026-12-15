"use client";

import { useEffect, useRef, useState } from "react";

/** The three ways to take a citation away: copy a line of text, or download a BibTeX or RIS file. */
export type CiteData = { plain: string; bibtex: string; ris: string; fileBase: string };
export type UseItLabels = { cite: string; citePlain: string; citeBibtex: string; citeRis: string; share: string; print: string; copied: string; linkCopied: string };
export type UseItClasses = { wrap?: string; button: string; menu: string; item: string };

/** Copies a line of text and says so through `onNote`; a blocked clipboard stays silent. */
async function copyText(text: string, note: string, onNote: (s: string) => void) {
  try { await navigator.clipboard.writeText(text); onNote(note); } catch { onNote(""); }
}

function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

/** "Cite this piece" opens a small menu of the three formats instead of a row of separate buttons. */
export function CiteMenu({ cite, labels, classes, onNote }: { cite: CiteData; labels: UseItLabels; classes: UseItClasses; onNote: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const pick = (fn: () => void) => () => { fn(); setOpen(false); };
  return (
    <div ref={box} className={classes.wrap}>
      <button type="button" className={classes.button} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        {labels.cite} <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className={classes.menu} role="group" aria-label={labels.cite}>
          <button type="button" className={classes.item} onClick={pick(() => void copyText(cite.plain, labels.copied, onNote))}>{labels.citePlain}</button>
          <button type="button" className={classes.item} onClick={pick(() => download(cite.bibtex, `${cite.fileBase}.bib`, "application/x-bibtex"))}>{labels.citeBibtex}</button>
          <button type="button" className={classes.item} onClick={pick(() => download(cite.ris, `${cite.fileBase}.ris`, "application/x-research-info-systems"))}>{labels.citeRis}</button>
        </div>
      )}
    </div>
  );
}

/** Opens the device's share sheet where there is one; otherwise copies the link, so the button always does something. */
export function ShareButton({ url, title, labels, className, onNote }: { url: string; title: string; labels: UseItLabels; className: string; onNote: (s: string) => void }) {
  const go = async () => {
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    }
    await copyText(url, labels.linkCopied, onNote);
  };
  return <button type="button" className={className} onClick={() => void go()}>{labels.share}</button>;
}

/** A status message that clears itself. */
export function useNote(ms = 2500) {
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const set = (s: string) => { setNote(s); window.clearTimeout(timer.current); if (s) timer.current = window.setTimeout(() => setNote(""), ms); };
  return [note, set] as const;
}
