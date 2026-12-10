"use client";

import { useState } from "react";
import styles from "./Media.module.css";

type Track = { src: string; lang: string };

/**
 * Click-to-load: nothing from a third party (or the video file) is requested until the viewer presses play.
 * Hosted files use the native player with preload="metadata". Embeds use the provider's privacy-enhanced address.
 */
export function VideoPlayer({ title, poster, src, embed, captions }: { title: string; poster?: { url: string; alt: string } | null; src?: string; embed?: string; captions?: Track | null }) {
  const [on, setOn] = useState(false);
  return (
    <div>
      <div className={styles.video}>
        {on ? (
          embed ? <iframe src={embed} title={title} allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          : <video controls autoPlay preload="metadata" poster={poster?.url} crossOrigin="anonymous" aria-label={title}>
              {src && <source src={src} />}
              {captions && <track kind="captions" src={captions.src} srcLang={captions.lang} label="Captions" default />}
            </video>
        ) : (
          <button type="button" className={styles.poster} onClick={() => setOn(true)} aria-label={`Play video: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {poster && <img src={poster.url} alt="" loading="lazy" decoding="async" />}
            <span className={styles.bigPlay} aria-hidden="true" />
          </button>
        )}
      </div>
      {embed && !on && <p className={styles.note}>Playing loads the video from the provider’s privacy-enhanced player.</p>}
    </div>
  );
}
