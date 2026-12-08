"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Button } from "../Button";
import { Chip } from "../Button/Controls";
import type { GalleryFullDTO } from "../../lib/content/types";
import styles from "./Gallery.module.css";

export type GalleryLabels = {
  filter: string; count: string; empty: string; open: string; untitled: string; close: string; prev: string; next: string; dialog: string;
  credit: string; place: string; date: string; form: string; licence: string; consent: string; consentOk: string; related: string;
  forms: Record<string, string>;
};

const SIZES = ["", "wide", "", "tall", "", "", "big", "", "wide", ""] as const;
const fmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const fdate = (v?: string) => (v && !Number.isNaN(new Date(v).getTime()) ? fmt.format(new Date(v)) : undefined);
const safeSrc = (u: string) => (u.startsWith("https://cdn.sanity.io/") ? `${u}?w=960&auto=format&q=80` : u);

export function GalleryWall({ items, L }: { items: GalleryFullDTO[]; L: GalleryLabels }) {
  const [active, setActive] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // Chips are generated from the forms that actually exist in the data. None pressed means all.
  const forms = useMemo(() => [...new Set(items.map((i) => i.form))], [items]);
  const shown = useMemo(() => (active.size ? items.filter((i) => active.has(i.form)) : items), [items, active]);
  const current = shown.findIndex((i) => i._id === open);
  const item = current >= 0 ? shown[current] : null;

  const toggle = (f: string) => setActive((s) => { const n = new Set(s); if (n.has(f)) n.delete(f); else n.add(f); return n; });
  const show = (id: string, el: HTMLElement) => {
    opener.current = el;
    setOpen(id);
    requestAnimationFrame(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); });
  };
  const close = () => dialog.current?.close();
  const step = (d: number) => { if (shown.length) setOpen(shown[(current + d + shown.length) % shown.length]._id); };

  return (
    <>
      <div className={styles.filters} role="group" aria-label={L.filter}>
        {forms.map((f) => <Chip key={f} pressed={active.has(f)} onClick={() => toggle(f)}>{L.forms[f] ?? f}</Chip>)}
        <span className={styles.count} aria-live="polite">{L.count.replace("{n}", String(shown.length))}</span>
      </div>

      {shown.length === 0 ? <p className={styles.empty} role="status">{L.empty}</p> : (
        <ul className={styles.wall}>
          {shown.map((g, i) => {
            const look = g.image.treatment;
            const title = g.title ?? L.untitled;
            return (
              <li key={g._id}>
                <button
                  type="button" aria-label={L.open.replace("{title}", title)} aria-haspopup="dialog" onClick={(e) => show(g._id, e.currentTarget)}
                  className={[styles.tile, styles[SIZES[i % SIZES.length]], look !== "mono" && styles[look]].filter(Boolean).join(" ")}
                >
                  <span className={styles.form}>{L.forms[g.form] ?? g.form}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={safeSrc(g.image.url)} alt={g.image.alt} loading="lazy" decoding="async" />
                  <span className={styles.bar} aria-hidden="true"><strong>{title}</strong>{g.credit}{g.place ? `, ${g.place}` : ""}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Native dialog: focus moves in, Escape closes, focus returns to the tile. There is no report or upload control. */}
      <dialog
        ref={dialog} className={styles.dialog} aria-label={L.dialog}
        onClose={() => { setOpen(null); opener.current?.focus(); }}
        onClick={(e) => { if (e.target === dialog.current) close(); }}
      >
        {item && (
          <>
            <div className={styles.dlgBar}>
              <div style={{ display: "flex", gap: "var(--space-2)" }}>
                <Button size="s" kind="ghost" onClick={() => step(-1)}>{L.prev}</Button>
                <Button size="s" kind="ghost" onClick={() => step(1)}>{L.next}</Button>
              </div>
              <Button size="s" onClick={close} autoFocus>{L.close}</Button>
            </div>
            <div className={styles.dlgGrid}>
              <div className={styles.dlgImg}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={safeSrc(item.image.url)} alt={item.image.alt} />
              </div>
              <div className={styles.dlgMeta}>
                <h2>{item.title ?? L.untitled}</h2>
                <dl className={styles.dl}>
                  <dt>{L.credit}</dt><dd>{item.credit}</dd>
                  {item.place && <><dt>{L.place}</dt><dd>{item.place}</dd></>}
                  {fdate(item.date) && <><dt>{L.date}</dt><dd>{fdate(item.date)}</dd></>}
                  <dt>{L.form}</dt><dd>{L.forms[item.form] ?? item.form}</dd>
                  <dt>{L.licence}</dt><dd>{item.licence}</dd>
                  <dt>{L.consent}</dt><dd>{L.consentOk}</dd>
                </dl>
                {item.caption && <p>{item.caption}</p>}
                {item.relatedSlug && item.relatedTitle && <p><strong>{L.related}:</strong> <Link href={`/writing/${item.relatedSlug}`}>{item.relatedTitle}</Link></p>}
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
