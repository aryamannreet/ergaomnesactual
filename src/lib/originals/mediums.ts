/**
 * The eight Originals mediums, defined once. Nav, filters, routes, cards and metadata are all driven from here.
 * Sanity `medium` documents stay as they are; a work resolves to one of these slugs by its medium reference,
 * and falls back to its type or format when no recognised medium is set (see works.ts).
 */
export const MEDIUMS = [
  { slug: "writing", label: "Writing", plural: "Writing", description: "Essays, fiction and long-form text.", template: "text", card: "writing", motif: "lines" },
  { slug: "research", label: "Research", plural: "Research", description: "Papers, studies and sourced inquiry.", template: "text", card: "research", motif: "grid" },
  { slug: "photography", label: "Photography", plural: "Photography", description: "Photographs and photographic series.", template: "gallery", card: "photography", motif: "frame" },
  { slug: "film", label: "Film", plural: "Film", description: "Moving image, shorts and video essays.", template: "video", card: "film", motif: "play" },
  { slug: "sound", label: "Sound", plural: "Sound", description: "Music, recordings and spoken word.", template: "audio", card: "sound", motif: "wave" },
  { slug: "visual-art", label: "Visual art", plural: "Visual art", description: "Drawing, painting and image-making.", template: "viewer", card: "visual-art", motif: "dots" },
  { slug: "design", label: "Design", plural: "Design", description: "Systems, identities and case studies.", template: "case", card: "design", motif: "square" },
  { slug: "experimental", label: "Experimental", plural: "Experimental", description: "Work that does not fit one form.", template: "flexible", card: "experimental", motif: "slash" },
] as const;

export type MediumSlug = (typeof MEDIUMS)[number]["slug"];
export type MediumConfig = (typeof MEDIUMS)[number];

export const MEDIUM_SLUGS = MEDIUMS.map((m) => m.slug) as MediumSlug[];
export const isMediumSlug = (value: string): value is MediumSlug => (MEDIUM_SLUGS as string[]).includes(value);
export const getMedium = (slug: string): MediumConfig | undefined => MEDIUMS.find((m) => m.slug === slug);

/** Fallbacks when a work has no recognised medium reference. Keys are document types or creativeWork formats. */
export const FORMAT_TO_MEDIUM: Record<string, MediumSlug> = {
  article: "writing", paper: "research", photography: "photography", film: "film", audio: "sound",
  art: "visual-art", literature: "writing", interactive: "experimental", multidisciplinary: "experimental",
};

/** Slugs people may already have used on `medium` documents. */
const ALIASES: Record<string, MediumSlug> = {
  audio: "sound", "sound-and-music": "sound", video: "film", art: "visual-art", "art-and-design": "visual-art",
  literature: "writing", essay: "writing", essays: "writing", photo: "photography", interactive: "experimental",
};

export function resolveMedium(mediumSlug: string | null | undefined, fallbackKey: string): MediumSlug {
  if (mediumSlug) {
    if (isMediumSlug(mediumSlug)) return mediumSlug;
    if (ALIASES[mediumSlug]) return ALIASES[mediumSlug];
  }
  return FORMAT_TO_MEDIUM[fallbackKey] ?? "experimental";
}

export const originalsPath = (medium?: MediumSlug, slug?: string) => ["/originals", medium, slug].filter(Boolean).join("/");
export const AUTHOR = { name: "Aryamann Reet", url: "https://aryamannreet.in" } as const;
export const DEFAULT_LICENCE = "Individual works are subject to their respective licences.";
