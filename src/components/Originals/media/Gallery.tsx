"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Media.module.css";

export type GalleryImage = { url: string; w: number; h: number; alt: string; caption?: string; credit?: string };
const WIDTHS = [400, 640, 960, 1280];
const cdn = (u: string) => u.startsWith("https://cdn.sanity.io/");
export const srcSet = (u: string) => (cdn(u) ? WIDTHS.map((w) => `${u}?w=${w}&auto=format&q=80 ${w}w`).join(", ") : undefined);

/** Image with its aspect ratio reserved, so nothing shifts while it loads. */
export function Pic({ img, sizes, eager = false, className }: { img: GalleryImage; sizes: string; eager?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={cdn(img.url) ? `${img.url}?w=960&auto=format&q=80` : img.url} srcSet={srcSet(img.url)} sizes={srcSet(img.url) ? sizes : undefined}
      width={img.w} height={img.h} style={{ aspectRatio: `${img.w} / ${img.h}` }} alt={img.alt} loading={eager ? "eager" : "lazy"} decoding="async" />
  );
}

/**
 * Grid plus lightbox on a native <dialog>: the browser traps focus, makes the page inert and closes on Escape.
 * Arrow keys move between images, Home/End jump, and focus returns to the thumbnail that opened it.
 */
export function GalleryGrid({ images, label }: { images: GalleryImage[]; label: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [i, setI] = useState<number | null>(null);
  const count = images.length;

  const open = (n: number, from: HTMLElement) => { opener.current = from; setI(n); };
  const close = () => { dlg.current?.close(); };
  const step = (d: number) => setI((n) => (n === null ? n : (n + d + count) % count));

  useEffect(() => { if (i !== null && dlg.current && !dlg.current.open) dlg.current.showModal(); }, [i]);
  const cur = i === null ? null : images[i];

  return (
    <>
      <ul className={styles.gallery} aria-label={label}>
        {images.map((img, n) => (
          <li key={img.url + n}>
            <button type="button" className={styles.thumb} onClick={(e) => open(n, e.currentTarget)} aria-label={`Open image ${n + 1} of ${count}: ${img.alt}`}>
              <Pic img={img} sizes="(min-width: 1000px) 25vw, 50vw" eager={n < 4} />
            </button>
            {img.caption && <p className={styles.cap}>{img.caption}</p>}
          </li>
        ))}
      </ul>
      <dialog ref={dlg} className={styles.dialog} aria-label={`${label} lightbox`}
        onClose={() => { setI(null); opener.current?.focus(); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
          else if (e.key === "Home") { e.preventDefault(); setI(0); }
          else if (e.key === "End") { e.preventDefault(); setI(count - 1); }
        }}>
        {cur && i !== null && (
          <div className={styles.dlgBody}>
            <div className={styles.dlgBar}>
              <span className={styles.time} aria-live="polite">Image {i + 1} of {count}</span>
              <span className={styles.row}>
                <button type="button" className={styles.btn} onClick={() => step(-1)} aria-label="Previous image">←</button>
                <button type="button" className={styles.btn} onClick={() => step(1)} aria-label="Next image">→</button>
                <button type="button" className={styles.btn} onClick={close} autoFocus>Close</button>
              </span>
            </div>
            <div className={styles.dlgImg}><Pic img={cur} sizes="96vw" eager /></div>
            <p className={styles.cap}>{[cur.caption, cur.credit].filter(Boolean).join(" · ")}</p>
          </div>
        )}
      </dialog>
    </>
  );
}
