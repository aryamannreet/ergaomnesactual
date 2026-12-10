import { getMedium, type MediumSlug } from "../../lib/originals/mediums";
import type { OriginalCard } from "../../lib/originals/works";
import { WorkCard } from "./WorkCard";
import styles from "./Originals.module.css";

/** Layout per medium. The card itself is chosen inside WorkCard from the work's own medium. */
export function MediumGrid({ works, medium, start = 0 }: { works: OriginalCard[]; medium?: MediumSlug; start?: number }) {
  const cls = medium === "photography" ? styles.masonry : medium === "film" ? `${styles.grid} ${styles.gridFilm}` : medium === "sound" || medium === "writing" || medium === "research" ? styles.gridRows : styles.grid;
  return (
    <ul className={cls} aria-label={medium ? getMedium(medium)?.plural : "Works"}>
      {works.map((w, i) => <li key={w.id}><WorkCard work={w} index={i + start} /></li>)}
    </ul>
  );
}
