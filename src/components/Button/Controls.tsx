"use client";

import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";

/** Multi-select filter chip. Pressed state is owned by the parent. */
export function Chip({ pressed, ...rest }: { pressed: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed">) {
  return <button type="button" {...rest} aria-pressed={pressed} className={styles.chip} />;
}

/** Single-choice segmented control, for example Concrete | Night. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className={styles.seg}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
