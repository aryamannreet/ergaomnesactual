"use client";

import { useState } from "react";
import { isExternal } from "../../lib/safe/href";
import styles from "./Masthead.module.css";

export type TickerItemView = { text: string; href: string | null };

export function Ticker({ items, region, pauseLabel, playLabel }: { items: TickerItemView[]; region: string; pauseLabel: string; playLabel: string }) {
  const [paused, setPaused] = useState(false);
  if (items.length === 0) return null;

  const row = (interactive: boolean) =>
    items.map((i, n) => {
      const inner = (<><i className={styles.square} aria-hidden="true" />{i.text}</>);
      if (interactive && i.href) {
        return <a key={n} href={i.href} className={styles.item} {...(isExternal(i.href) ? { rel: "noopener noreferrer" } : {})}>{inner}</a>;
      }
      return <span key={n} className={styles.item}>{inner}</span>;
    });

  return (
    <div className={styles.ticker} data-paused={paused} role="region" aria-label={region}>
      <div className={styles.track}>
        <div className={styles.half}>{row(true)}</div>
        {/* Visual duplicate for a seamless loop; hidden from assistive tech and the tab order. */}
        <div className={styles.half} aria-hidden="true">{row(false)}</div>
      </div>
      <button type="button" className={styles.pause} onClick={() => setPaused((p) => !p)}>
        {paused ? playLabel : pauseLabel}
      </button>
    </div>
  );
}
