import { z } from "zod";
import { BRANCHES } from "./branch";

/**
 * Raw shapes returned by the allow-list GROQ projections (and by the sample source).
 * Parsed with zod; anything that does not fit is dropped rather than rendered.
 * There is deliberately no field here for real names, emails or any Identity data.
 */
const str = z.string().nullish().transform((v) => v ?? undefined);
export const mediumRaw = z.object({ name: z.string().min(1), slug: z.string().min(1) }).nullish().transform((value) => value ?? null);
export const creativeCreditsRaw = z.array(z.object({ role: z.string(), name: z.string(), slug: str })).nullish().transform((value) => value ?? []);

export const TREATMENTS = ["mono", "halftone", "red", "mark"] as const;
export type Treatment = (typeof TREATMENTS)[number];
const treatment = z.enum(TREATMENTS).nullish().transform((v) => v ?? "mono");

export const imageRaw = z.object({
  url: z.string().refine((u) => u.startsWith("https://cdn.sanity.io/") || u.startsWith("/sample/"), "Image must come from the CMS asset store"),
  w: z.number().nullish().transform((v) => v ?? 1200),
  h: z.number().nullish().transform((v) => v ?? 630),
  alt: z.string().min(1),
  credit: str,
  treatment,
});
export type ImageDTO = z.infer<typeof imageRaw>;
/** An image that fails validation (for example missing alt text) is dropped, never shown. */
export const optionalImage = z.unknown().transform((v) => {
  const r = imageRaw.safeParse(v);
  return r.success ? r.data : null;
});

export const TIERS = ["core", "editor", "adviser", "contributor", "member"] as const;
export type Tier = (typeof TIERS)[number];

export const personRaw = z.object({
  _id: z.string(),
  displayName: z.string().min(1),
  kind: z.enum(["real", "pen"]).catch("real"),
  slug: str,
  role: str,
  tier: z.enum(TIERS).catch("contributor"),
  editorialTeam: z.literal(true).optional().catch(undefined),
  bio: str,
  /** True only when the person's consent record says their name may be shown. Missing means no. */
  nameConsent: z.boolean().nullish().transform((v) => v === true),
  photo: optionalImage.optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })).nullish().transform((v) => v ?? []),
  section: str,
  sortOrder: z.number().nullish().transform((v) => v ?? 100),
});
export type PersonDTO = Omit<z.infer<typeof personRaw>, "photo"> & { photo: ImageDTO | null };

export const bylineRaw = z.object({
  creditMode: z.enum(["real", "pen", "anonymous"]).catch("anonymous"),
  role: str,
  person: personRaw.nullish().transform((v) => v ?? null),
});
export type BylineRaw = z.infer<typeof bylineRaw>;

export const sectionRaw = z.object({ _id: z.string().optional(), name: z.string(), slug: z.string(), description: str });
export type SectionDTO = z.infer<typeof sectionRaw>;

export const LABELS = ["explainer", "analysis", "opinion", "guide"] as const;
export type Label = (typeof LABELS)[number];

/* ---------- Portable Text (explicit subset we render) ---------- */
const span = z.object({ _key: str, _type: z.literal("span"), text: z.string(), marks: z.array(z.string()).nullish().transform((v) => v ?? []) });
const markDef = z.object({ _key: z.string(), _type: z.string(), ref: str, href: str });
export const ptBlockRaw = z.object({
  _key: str,
  _type: z.literal("block"),
  style: z.string().nullish().transform((v) => v ?? "normal"),
  listItem: str,
  level: z.number().nullish().transform((v) => v ?? 1),
  children: z.array(span),
  markDefs: z.array(markDef).nullish().transform((v) => v ?? []),
});
export const pullQuoteRaw = z.object({ _key: str, _type: z.literal("pullQuote"), quote: z.string(), highlight: str, attribution: str });
export const tableRaw = z.object({
  _key: str,
  _type: z.literal("bodyTable"),
  caption: str,
  rows: z.array(z.object({ cells: z.array(z.string()) })),
});
export const bodyImageRaw = z.object({
  _key: str,
  _type: z.literal("treatedImage"),
  url: z.string().nullish(),
  w: z.number().nullish(),
  h: z.number().nullish(),
  alt: str,
  credit: str,
  treatment,
});
export const ptRaw = z.union([ptBlockRaw, pullQuoteRaw, tableRaw, bodyImageRaw]);
export type PtBlock = z.infer<typeof ptBlockRaw>;
export type PtNode = z.infer<typeof ptRaw>;
export type PortableBody = PtNode[];

/** Parse a body array, dropping malformed nodes instead of failing the page. */
export function parseBody(raw: unknown): PortableBody {
  if (!Array.isArray(raw)) return [];
  const out: PortableBody = [];
  for (const node of raw) {
    const r = ptRaw.safeParse(node);
    if (r.success) out.push(r.data);
  }
  return out;
}

/* ---------- Glossary, citations, notices ---------- */
export const glossaryRaw = z.object({ _id: z.string(), term: z.string(), slug: str, definition: z.string(), source: str });
export type GlossaryTerm = z.infer<typeof glossaryRaw>;

export const CITATION_TYPES = ["court", "statute", "treaty", "resolution", "report", "article", "interview", "other"] as const;
export type CitationType = (typeof CITATION_TYPES)[number];
export const citationRaw = z.object({
  _id: z.string(),
  type: z.enum(CITATION_TYPES).catch("other"),
  source: z.string(),
  pinpoint: str,
  url: str,
  archivedUrl: str,
  accessDate: str,
  notAvailableOnline: z.boolean().nullish().transform((v) => v ?? false),
});
export type CitationDTO = z.infer<typeof citationRaw>;

export const NOTICE_KINDS = ["correction", "editors-note", "disclosure", "disclaimer"] as const;
export const noticeRaw = z.object({
  _id: z.string(),
  kind: z.enum(NOTICE_KINDS),
  date: str,
  text: z.string(),
  showAtTop: z.boolean().nullish().transform((v) => v ?? false),
  version: str,
  editor: str,
  amendment: z.enum(["typographical", "material"]).nullish().catch(null),
});
export type NoticeDTO = z.infer<typeof noticeRaw>;

/* ---------- Articles ---------- */
const articleListBase = {
  branch: z.enum(BRANCHES).catch("publications"),
  medium: mediumRaw,
  creativeCredits: creativeCreditsRaw,
  _id: z.string(),
  slug: z.string(),
  title: z.string(),
  label: z.enum(LABELS).catch("explainer"),
  lede: str,
  publishedAt: z.string(),
  updatedAt: str,
  featured: z.boolean().nullish().transform((v) => v ?? false),
  bodyChars: z.number().nullish().transform((v) => v ?? 0),
  section: sectionRaw.nullish().transform((v) => v ?? null),
  hero: optionalImage.optional(),
  bylines: z.array(bylineRaw).nullish().transform((v) => v ?? []),
};
export const articleListRaw = z.object(articleListBase);
export const articleFullRaw = z.object({
  ...articleListBase,
  body: z.unknown().optional(),
  disclosure: str,
  nothingToDisclose: z.boolean().nullish().transform((v) => v ?? false),
  citationRefs: z.array(z.string()).nullish().transform((v) => v ?? []),
  relatedIds: z.array(z.string()).nullish().transform((v) => v ?? []),
  factCheckedAt: str,
  secondReader: str,
});

/* ---------- Papers ---------- */
export const TRAIL_STEPS = ["submitted", "under-review", "revised", "published"] as const;
export type TrailStep = (typeof TRAIL_STEPS)[number];
const trailRaw = z.object({ step: z.enum(TRAIL_STEPS), date: str, note: str });
const versionRaw = z.object({ number: z.number(), date: str, changeNote: str });
const reviewerRaw = z.object({ name: z.string(), comments: str });
const paperBase = {
  branch: z.enum(BRANCHES).catch("publications"),
  medium: mediumRaw,
  creativeCredits: creativeCreditsRaw,
  _id: z.string(),
  slug: z.string(),
  title: z.string(),
  abstract: z.string(),
  keywords: z.array(z.string()).nullish().transform((v) => v ?? []),
  publishedAt: str,
  submittedAt: str,
  published: z.boolean().nullish().transform((v) => v ?? false),
  section: sectionRaw.nullish().transform((v) => v ?? null),
  bylines: z.array(bylineRaw).nullish().transform((v) => v ?? []),
  trail: z.array(trailRaw).nullish().transform((v) => v ?? []),
  versions: z.array(versionRaw).nullish().transform((v) => v ?? []),
  reviewers: z.array(reviewerRaw).nullish().transform((v) => v ?? []),
  reviewerCount: z.number().nullish().transform((v) => v ?? 0),
  pdfUrl: str,
  licence: str,
  doi: str,
  bodyChars: z.number().nullish().transform((v) => v ?? 0),
};
export const paperListRaw = z.object(paperBase);
export const paperFullRaw = z.object({
  ...paperBase,
  body: z.unknown().optional(),
  citationRefs: z.array(z.string()).nullish().transform((v) => v ?? []),
});

/* ---------- Pages (builder) ---------- */
export const BLOCK_TYPES = [
  "hero", "richText", "imageBlock", "pullQuote", "columns", "faq", "teamList", "articleList",
  "galleryStrip", "newsletter", "callToAction", "tableBlock", "embed", "noticeBlock", "divider",
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const blockRaw = z.object({
  _key: z.string(),
  _type: z.enum(BLOCK_TYPES),
  eyebrow: str, heading: str, lede: str, text: str, kind: str, date: str,
  label: str, href: str, caption: str, mode: str, embedUrl: str, embedTitle: str,
  count: z.number().nullish().transform((v) => v ?? undefined),
  tiers: z.array(z.string()).nullish().transform((v) => v ?? []),
  sectionSlug: str,
  manualIds: z.array(z.string()).nullish().transform((v) => v ?? []),
  quote: str, highlight: str, attribution: str,
  body: z.unknown().optional(), left: z.unknown().optional(), right: z.unknown().optional(),
  imageUrl: str, imageW: z.number().nullish(), imageH: z.number().nullish(), alt: str, credit: str, treatment,
  items: z.array(z.object({ _key: str, question: z.string(), answer: z.unknown().optional() })).nullish().transform((v) => v ?? []),
  header: z.array(z.string()).nullish().transform((v) => v ?? []),
  rows: z.array(z.object({ cells: z.array(z.string()) })).nullish().transform((v) => v ?? []),
});
export type BlockRaw = z.infer<typeof blockRaw>;

export const pageRaw = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string(),
  themeOverride: z.enum(["none", "concrete", "night"]).nullish().transform((v) => v ?? "none"),
  lastUpdatedDate: str,
  seoTitle: str,
  seoDescription: str,
  blocks: z.array(z.unknown()).nullish().transform((v) => v ?? []),
});

export const galleryItemRaw = z.object({
  _id: z.string(),
  title: str,
  credit: z.string(),
  caption: str,
  image: optionalImage,
});
export type GalleryItemDTO = z.infer<typeof galleryItemRaw>;

export const GALLERY_FORMS = ["photography", "poster", "zine", "illustration", "video", "document"] as const;
export type GalleryForm = (typeof GALLERY_FORMS)[number];

/** Full gallery item for the wall and lightbox. Only items that passed every publish gate reach this shape. */
export const galleryFullRaw = z.object({
  _id: z.string(),
  title: str,
  form: z.enum(GALLERY_FORMS).catch("photography"),
  credit: z.string().min(1),
  place: str,
  date: str,
  caption: str,
  licence: z.string().min(1),
  image: imageRaw,
  relatedTitle: str,
  relatedSlug: str,
});
export type GalleryFullDTO = z.infer<typeof galleryFullRaw>;

export const wantedTopicRaw = z.object({
  _id: z.string(),
  title: z.string().min(1),
  section: str,
  length: str,
  deadline: str,
});
export type WantedTopicDTO = z.infer<typeof wantedTopicRaw>;
