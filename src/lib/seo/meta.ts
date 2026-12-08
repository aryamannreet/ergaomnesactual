import type { Metadata } from "next";
import { OG_SIZE } from "./og-constants";

/**
 * Open Graph and Twitter metadata for a page that has its own share card.
 * A page-level `openGraph` replaces the layout's whole object (Next does not deep-merge), so the site name is repeated here.
 * `imagePath` is relative; the layout's metadataBase (the public site address) makes it absolute.
 */
export function shareMetadata(o: { siteName: string; title: string; description?: string; path: string; imagePath: string; alt: string; publishedTime?: string }): Pick<Metadata, "openGraph" | "twitter"> {
  const image = { url: o.imagePath, width: OG_SIZE.width, height: OG_SIZE.height, alt: o.alt };
  return {
    openGraph: {
      type: "article", siteName: o.siteName, title: o.title, description: o.description, url: o.path, locale: "en_GB",
      ...(o.publishedTime ? { publishedTime: o.publishedTime } : {}), images: [image],
    },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: [{ url: o.imagePath, alt: o.alt }] },
  };
}
