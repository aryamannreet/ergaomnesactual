import Link from "next/link";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import { formatDate } from "../../lib/format";
import { getMedium, type MediumSlug } from "../../lib/originals/mediums";
import { formatRuntime, type OriginalCard } from "../../lib/originals/works";
import styles from "./Originals.module.css";

const meta = (parts: (string | number | undefined | false | null)[]) => parts.filter(Boolean).join(" / ");
const pad = (n: number) => String(n).padStart(2, "0");
const year = (w: OriginalCard) => w.year ?? (w.publishedAt ? new Date(w.publishedAt).getUTCFullYear() : undefined);

/** Deterministic bar heights so the static waveform motif is stable between renders. */
function bars(seed: string, n = 40) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: n }, (_, i) => { h = (h * 1664525 + 1013904223) >>> 0; return 20 + ((h >>> 8) % 80) + (i % 7 === 0 ? 0 : 0); });
}

function Title({ w, level = 3 }: { w: OriginalCard; level?: 2 | 3 }) {
  const H = `h${level}` as "h2" | "h3";
  return <H><Link href={w.href}>{w.title}</Link></H>;
}

/** Medium tag shown on text cards. */
function MediumTag({ medium }: { medium: MediumSlug }) {
  return <span className={`${styles.tag} ${styles.tagMedium}`}>{getMedium(medium)?.label}</span>;
}

/** No cover: a slab block carrying the medium label, so no card ever shows an empty band. */
function Cover({ w, ratio, treatment }: { w: OriginalCard; ratio: "card" | "hero"; treatment: "mono" | "halftone" }) {
  if (!w.cover) return <div className={styles.slabBlock} aria-hidden="true">{getMedium(w.medium)?.label}</div>;
  return <TreatedImage image={w.cover} ratio={ratio} treatment={treatment} frameless sizes="(min-width: 1000px) 33vw, 100vw" />;
}

/**
 * One card component for all eight mediums. The variant comes from the medium config, never from the caller.
 * Every card is a single link (the title's link is stretched over the card); focus shows on the whole card.
 */
export function WorkCard({ work: w, index, variant }: { work: OriginalCard; index: number; variant?: MediumSlug }) {
  const v = variant ?? w.medium;
  const n = pad(index + 1);
  switch (v) {
    case "photography":
      return (
        <article data-reveal="" className={styles.card}>
          <div className={styles.cardMedia}><Cover w={w} ratio="card" treatment="mono" /></div>
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), w.place, w.imageCount && `${w.imageCount} images`])}</p>
        </article>
      );
    case "visual-art":
      return (
        <article data-reveal="" className={styles.card}>
          <div className={styles.cardMedia}><Cover w={w} ratio="card" treatment="halftone" /></div>
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), w.discipline, w.dimensions])}</p>
        </article>
      );
    case "design":
      return (
        <article data-reveal="" className={styles.card}>
          <div className={styles.cardMedia}><Cover w={w} ratio="card" treatment="mono" /></div>
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), w.discipline])}</p>
        </article>
      );
    case "film":
      return (
        <article data-reveal="" className={styles.card}>
          <div className={`${styles.cardMedia} ${styles.mediaWrap}`}>
            <Cover w={w} ratio="hero" treatment="mono" />
            <span className={styles.play} aria-hidden="true" />
          </div>
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), formatRuntime(w.durationSeconds), w.captioned && "Captioned"])}</p>
        </article>
      );
    case "sound":
      return (
        <article className={`${styles.card} ${styles.cardSound}`}>
          <div className={styles.wave} aria-hidden="true">{bars(w.id).map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}</div>
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), formatRuntime(w.durationSeconds)])}</p>
        </article>
      );
    case "experimental":
      return (
        <article className={`${styles.card} ${styles.cardExp}`}>
          <span className={styles.num} aria-hidden="true">{n}</span>
          <MediumTag medium={w.medium} />
          <Title w={w} />
          <p className={styles.meta}>{meta([year(w), w.discipline, formatRuntime(w.durationSeconds)])}</p>
        </article>
      );
    case "research":
    case "writing":
    default:
      return (
        <article data-reveal="" className={styles.card}>
          <div className={styles.tags}><MediumTag medium={w.medium} /><span className={styles.meta} aria-hidden="true">{n}</span></div>
          <Title w={w} />
          {w.standfirst && <p>{w.standfirst}</p>}
          <p className={styles.meta}>{meta([formatDate(w.publishedAt), w.minutes && `${w.minutes} min read`, v === "research" && w.discipline && `Type: ${w.discipline}`])}</p>
        </article>
      );
  }
}
