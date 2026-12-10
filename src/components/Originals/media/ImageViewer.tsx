"use client";

import { useRef, useState } from "react";
import { Pic, type GalleryImage } from "./Gallery";
import styles from "./Media.module.css";

/** Large image with a full-screen viewer. Zoom toggles between fit and actual size; everything is a real button. */
export function ImageViewer({ image, treatmentClass }: { image: GalleryImage; treatmentClass?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(false);
  return (
    <div>
      <button ref={opener} type="button" className={`${styles.thumb} ${treatmentClass ?? ""}`} onClick={() => { setZoom(false); dlg.current?.showModal(); }} aria-label={`View full screen: ${image.alt}`}>
        <Pic img={image} sizes="(min-width: 1200px) 1200px, 100vw" eager />
      </button>
      <dialog ref={dlg} className={styles.dialog} aria-label="Image viewer" onClose={() => opener.current?.focus()}>
        <div className={styles.dlgBody}>
          <div className={styles.dlgBar}>
            <span className={styles.time}>{zoom ? "Actual size" : "Fit to screen"}</span>
            <span className={styles.row}>
              <button type="button" className={styles.btn} aria-pressed={zoom} onClick={() => setZoom((z) => !z)}>{zoom ? "Zoom out" : "Zoom in"}</button>
              <button type="button" className={styles.btn} onClick={() => dlg.current?.close()} autoFocus>Close</button>
            </span>
          </div>
          <div className={styles.dlgImg} data-zoom={zoom}><Pic img={image} sizes="100vw" eager /></div>
        </div>
      </dialog>
    </div>
  );
}
