import type { Metadata } from "next";
import { absoluteUrl } from "../site-url";
import { isoDate } from "../format";
import type { JsonLd } from "../seo/jsonld";
import { AUTHOR, type MediumSlug } from "./mediums";
import type { OriginalDetail } from "./works";

export const originalsTitle = (work: string, medium: string) => `${work} · ${medium} · Erga Omnes Originals`;

export const authorLd = (): JsonLd => ({ "@type": "Person", name: AUTHOR.name, url: AUTHOR.url, sameAs: [AUTHOR.url] });

/** Items are [name, path] pairs, in order. Always starts with the section root. */
export function breadcrumbJsonLd(items: [string, string][]): JsonLd {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) })),
  };
}

type Facts = { title: string; description?: string; path: string; image?: string; date?: string; medium: MediumSlug; images?: string[]; duration?: number; audioUrl?: string; videoUrl?: string };

/** One JSON-LD type per medium, always with author Aryamann Reet and his site as sameAs. */
export function workJsonLd(f: Facts): JsonLd {
  const base = { "@context": "https://schema.org", name: f.title, headline: f.title, ...(f.description ? { description: f.description } : {}), url: absoluteUrl(f.path),
    ...(f.image ? { image: f.image } : {}), ...(f.date ? { datePublished: isoDate(f.date) } : {}), author: authorLd(), inLanguage: "en" };
  const iso = (s?: number) => (s ? `PT${Math.floor(s / 3600)}H${Math.floor((s % 3600) / 60)}M${Math.floor(s % 60)}S` : undefined);
  switch (f.medium) {
    case "writing": case "research": return { ...base, "@type": "Article" };
    case "photography": return f.images && f.images.length > 1
      ? { ...base, "@type": "ImageGallery", image: f.images }
      : { ...base, "@type": "ImageObject", contentUrl: f.image };
    case "film": return { ...base, "@type": "VideoObject", uploadDate: isoDate(f.date), ...(f.image ? { thumbnailUrl: f.image } : {}), ...(f.duration ? { duration: iso(f.duration) } : {}), ...(f.videoUrl ? { contentUrl: f.videoUrl } : {}) };
    case "sound": return { ...base, "@type": "AudioObject", ...(f.duration ? { duration: iso(f.duration) } : {}), ...(f.audioUrl ? { contentUrl: f.audioUrl } : {}) };
    default: return { ...base, "@type": "CreativeWork" };
  }
}

export function detailMetadata(d: OriginalDetail, path: string, mediumLabel: string): Metadata {
  const title = d.kind === "paper" ? d.data.title : d.data.title;
  const description = d.kind === "article" ? d.data.lede : d.kind === "paper" ? d.data.abstract : d.data.seoDescription || d.data.description;
  const image = d.kind === "article" ? d.data.hero : d.kind === "creative" ? d.data.cover : null;
  const full = originalsTitle(d.kind === "creative" && d.data.seoTitle ? d.data.seoTitle : title, mediumLabel);
  return {
    title: { absolute: full }, description, alternates: { canonical: absoluteUrl(path) },
    // With no cover the layout's site-wide image applies; page-level openGraph replaces it, so only set it with an image.
    openGraph: { type: "article", title: full, description, url: absoluteUrl(path), siteName: "Erga Omnes", ...(image ? { images: [{ url: image.url, alt: image.alt }] } : { images: [{ url: "/og" }] }) },
    twitter: { card: "summary_large_image", title: full, description, images: image ? [{ url: image.url, alt: image.alt }] : [{ url: "/og" }] },
  };
}
