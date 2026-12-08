"use client";

import styles from "./PaperPage.module.css";

/** Downloads a ready-made BibTeX or RIS file. The text is built on the server from the paper record. */
export function CiteExport({ bibtex, ris, bibLabel, risLabel, fileBase }: { bibtex: string; ris: string; bibLabel: string; risLabel: string; fileBase: string }) {
  const save = (text: string, ext: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <button type="button" className={styles.btn} onClick={() => save(bibtex, "bib", "application/x-bibtex")}>{bibLabel}</button>
      <button type="button" className={styles.btn} onClick={() => save(ris, "ris", "application/x-research-info-systems")}>{risLabel}</button>
    </>
  );
}
