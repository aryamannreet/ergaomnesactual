"use client";

import { useEffect } from "react";

/**
 * Links a term (or citation number) in the text to its note in the margin, and back.
 * Hover or keyboard focus on either side marks both, using a data attribute that the CSS styles.
 * Mounted once per article; renders nothing.
 */
export function MarginSync() {
  useEffect(() => {
    const set = (key: string | null, on: boolean) => {
      if (!key) return;
      document.querySelectorAll<HTMLElement>(`[data-linkkey="${CSS.escape(key)}"]`).forEach((el) => {
        if (on) el.setAttribute("data-linked", "true");
        else el.removeAttribute("data-linked");
      });
    };
    const keyOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-linkkey]")?.dataset.linkkey ?? null : null);
    const over = (e: Event) => set(keyOf(e.target), true);
    const out = (e: Event) => set(keyOf(e.target), false);
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseout", out);
    document.addEventListener("focusin", over);
    document.addEventListener("focusout", out);
    return () => {
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
      document.removeEventListener("focusin", over);
      document.removeEventListener("focusout", out);
    };
  }, []);
  return null;
}
