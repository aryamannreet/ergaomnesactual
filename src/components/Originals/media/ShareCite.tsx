"use client";

import { CiteMenu, ShareButton, useNote, type CiteData, type UseItLabels } from "../../ArticlePage/UseIt";
import styles from "./Media.module.css";

/** Share (share sheet, or copy link) and a Cite menu, for works that have no side rail (audio, video, images). */
export function ShareCite({ url, title, cite, labels }: { url: string; title: string; cite: CiteData; labels: UseItLabels }) {
  const [note, setNote] = useNote();
  return (
    <>
      <ShareButton url={url} title={title} labels={labels} className={styles.btn} onNote={setNote} />
      <CiteMenu cite={cite} labels={labels} onNote={setNote} classes={{ wrap: styles.citeWrap, button: styles.btn, menu: styles.citeMenu, item: styles.citeItem }} />
      <span className="visually-hidden" role="status">{note}</span>
    </>
  );
}
