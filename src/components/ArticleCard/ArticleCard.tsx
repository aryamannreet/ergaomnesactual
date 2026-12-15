import Link from "next/link";
import type { ArticleItem } from "../../lib/content/repo";
import { creditLine, formatDate, isoDate, joinMeta } from "../../lib/format";
import { Tag } from "../Tag/Tag";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import styles from "./ArticleCard.module.css";

export type ArticleCardLabels = { label: string; minutes: string; anonymous: string };

/** The whole card is one link, so the author line is plain text (no nested links). */
export function ArticleCard({ article, lead = false, labels }: { article: ArticleItem; lead?: boolean; labels: ArticleCardLabels }) {
  const meta = joinMeta([formatDate(article.publishedAt), labels.minutes, creditLine(article.credits, labels.anonymous)]);
  return (
    <Link href={article.href} data-reveal="" className={`${styles.card} ${lead ? styles.lead : ""}`}>
      <TreatedImage
        image={article.hero}
        ratio="card"
        treatment={lead ? "red" : undefined}
        fallbackText={article.title}
        frameless
        sizes={lead ? "(min-width: 1000px) 55vw, 100vw" : "(min-width: 1000px) 33vw, 100vw"}
      />
      <div className={styles.body}>
        <Tag kind={article.label}>{labels.label}</Tag>
        <h3 className={styles.title}>{article.title}</h3>
        {article.lede && <p className={styles.dek}>{article.lede}</p>}
        <p className={styles.meta}><time dateTime={isoDate(article.publishedAt)}>{meta}</time></p>
      </div>
    </Link>
  );
}
