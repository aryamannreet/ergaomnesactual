import type { ReactNode } from "react";
import styles from "./Tag.module.css";

export const TAG_KINDS = ["explainer", "analysis", "opinion", "guide"] as const;
export type TagKind = (typeof TAG_KINDS)[number];

/** One tag per piece. The word is always shown, so meaning never depends on color alone. */
export function Tag({ kind, children }: { kind: TagKind; children: ReactNode }) {
  return <span className={`${styles.tag} ${styles[kind]}`}>{children}</span>;
}
