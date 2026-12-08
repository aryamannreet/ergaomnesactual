import type { ImageDTO, Treatment } from "../../lib/content/types";
import styles from "./ImageTreatment.module.css";

const WIDTHS = [400, 640, 960, 1280];
const isCdn = (u: string) => u.startsWith("https://cdn.sanity.io/");

/** Ratios from the Imagery section: hero 1.91:1, card 4:3, portrait 4:5. */
export type Ratio = "hero" | "card" | "portrait" | "square";

/**
 * One of four fixed looks, always inside a heavy square frame with a hard shadow.
 * No image (or one that failed validation) renders the typographic fallback from the Imagery rules:
 * a slab block with the headline set in display type.
 */
export function TreatedImage({
  image, ratio = "card", sizes = "(min-width: 1000px) 33vw, 100vw", fallbackText, priority = false, treatment, frameless = false,
}: {
  image: ImageDTO | null;
  ratio?: Ratio;
  sizes?: string;
  /** Headline shown on the slab block when there is no image. */
  fallbackText?: string;
  priority?: boolean;
  treatment?: Treatment;
  /** Card images sit inside a bordered card, so they drop their own frame. */
  frameless?: boolean;
}) {
  const look = treatment ?? image?.treatment ?? "mono";
  const cls = [styles.frame, styles[ratio], image ? styles[look] : styles.typographic, frameless && styles.frameless].filter(Boolean).join(" ");
  if (!image) {
    return <div className={cls}>{fallbackText && <span className={styles.fallbackText}>{fallbackText}</span>}</div>;
  }
  const srcSet = isCdn(image.url) ? WIDTHS.map((w) => `${image.url}?w=${w}&auto=format&q=80 ${w}w`).join(", ") : undefined;
  return (
    <div className={cls}>
      {/* A plain img: the CMS CDN does the resizing through the srcset above, so the Next image optimizer is not needed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={srcSet ? `${image.url}?w=960&auto=format&q=80` : image.url}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        width={image.w}
        height={image.h}
        alt={image.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : undefined}
      />
    </div>
  );
}

/** Figure with the credit in caption style directly under the image. */
export function Figure({ image, ratio = "hero", sizes, priority }: { image: ImageDTO; ratio?: Ratio; sizes?: string; priority?: boolean }) {
  return (
    <figure className={styles.figure}>
      <TreatedImage image={image} ratio={ratio} sizes={sizes} priority={priority} />
      {image.credit && <figcaption className={styles.credit}>{image.credit}</figcaption>}
    </figure>
  );
}
