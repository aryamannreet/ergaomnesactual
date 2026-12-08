import type { ReactNode } from "react";
import styles from "./Notice.module.css";

export const NOTICE_KINDS = ["correction", "editors-note", "disclosure", "disclaimer"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

const fmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/** `label` comes from Site text. `date` is an ISO string or Date; omitted for disclosure and disclaimer. */
export function Notice({ kind, label, date, children }: { kind: NoticeKind; label: string; date?: string | Date | null; children: ReactNode }) {
  const d = date ? new Date(date) : null;
  const valid = d && !Number.isNaN(d.getTime());
  return (
    <aside className={`${styles.notice} ${styles[kind]}`} aria-label={label}>
      <div>
        <div className={styles.label}>{label}</div>
        {valid && <time className={styles.date} dateTime={d.toISOString()}>{fmt.format(d)}</time>}
      </div>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
