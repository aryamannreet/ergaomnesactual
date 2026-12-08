"use client";

import { useSyncExternalStore } from "react";
import { Segmented } from "../Button/Controls";

export type Theme = "light" | "dark";
export const THEME_STORAGE_KEY = "eo-theme";
const EVENT = "eo-theme-change";

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
const read = (): Theme | null => {
  const v = document.documentElement.dataset.theme;
  return v === "light" || v === "dark" ? v : null;
};

export function ThemeToggle({ label, concrete, night, initial }: { label: string; concrete: string; night: string; initial: Theme }) {
  // The DOM attribute (set before paint by the inline script) is the source of truth.
  const theme = useSyncExternalStore(subscribe, () => read() ?? initial, () => initial);

  return (
    <Segmented<Theme>
      label={label}
      value={theme}
      options={[{ value: "light", label: concrete }, { value: "dark", label: night }]}
      onChange={(next) => {
        document.documentElement.dataset.theme = next;
        window.dispatchEvent(new Event(EVENT));
        try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* storage may be blocked; theme still applies this visit */ }
      }}
    />
  );
}
