"use client";

import { useEffect, useRef, type ReactNode } from "react";

const GAP = 12; // space kept between stacked notes, in px

/**
 * Keeps clustered notes from tearing the text apart. On wide screens each paragraph's notes are lifted out
 * of the row (so the paragraph keeps its own height) and stacked in the margin: every note sits level with
 * its paragraph, or just under the note before it when that margin is already full. Under 1000px, in print
 * and without JavaScript the notes stay in the normal flow beside or under their paragraph.
 */
export function MarginFlow({ className, children }: { className?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const wide = matchMedia("(min-width: 1000px)");
    let frame = 0;

    const reset = () => {
      el.removeAttribute("data-float");
      el.style.minHeight = "";
      el.querySelectorAll<HTMLElement>(":scope > [data-row] > [data-margin]").forEach((m) => { m.style.top = ""; m.style.width = ""; });
    };
    const layout = () => {
      frame = 0;
      if (!wide.matches) { reset(); return; }
      const rows = [...el.querySelectorAll<HTMLElement>(":scope > [data-row]")];
      el.setAttribute("data-float", "");
      const margins = rows.map((r) => r.querySelector<HTMLElement>(":scope > [data-margin]"));
      // Write first (everything level with its paragraph), then measure, so reads never wait on writes.
      margins.forEach((m, i) => {
        if (!m) return;
        const track = getComputedStyle(rows[i]).gridTemplateColumns.split(" ")[1];
        m.style.width = track && track.endsWith("px") ? track : "";
        m.style.top = "0px";
      });
      const base = el.getBoundingClientRect().top;
      let floor = -Infinity;
      let bottom = 0;
      margins.forEach((m, i) => {
        if (!m) return;
        const rowTop = rows[i].getBoundingClientRect().top - base;
        const top = Math.max(rowTop, floor);
        m.style.top = `${top - rowTop}px`;
        floor = top + m.offsetHeight + GAP;
        bottom = Math.max(bottom, top + m.offsetHeight);
      });
      el.style.minHeight = `${Math.ceil(bottom)}px`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(layout); };

    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    wide.addEventListener("change", schedule);
    void document.fonts?.ready.then(schedule);
    return () => { ro.disconnect(); wide.removeEventListener("change", schedule); cancelAnimationFrame(frame); reset(); };
  }, []);
  return <div ref={root} className={className}>{children}</div>;
}
