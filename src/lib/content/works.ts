import { cache } from "react";
import { z } from "zod";
import type { PreviewScope } from "../sanity/preview";
import { resolveBylines } from "../seo/credit";
import { BRANCHES } from "./branch";
import { COLLECTION_SECTIONS, CREATIVE_FORMATS } from "./formats";
import { COLLECTION_DETAILS, COLLECTION_PROJECTION, CREATIVE_PROJECTION, WORK_DETAILS } from "./queries";
import { getArticles, getPapers, type ArticleItem, type PaperItem } from "./repo";
import { runQuery } from "./source";
import { bylineRaw, creativeCreditsRaw, mediumRaw, optionalImage, parseBody, sectionRaw } from "./types";

const text = z.string().nullish().transform((value) => value ?? undefined);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const workBase = z.object({
  id: z.string(), slug, title: z.string(), description: z.string(), branch: z.enum(BRANCHES),
  format: z.custom<keyof typeof CREATIVE_FORMATS>((value) => typeof value === "string" && Object.hasOwn(CREATIVE_FORMATS, value)), publishedAt: z.string(),
  section: sectionRaw.nullish().transform((value) => value ?? null),
  medium: mediumRaw, cover: optionalImage, featured: z.boolean().nullish().transform((value) => value === true),
  tags: z.array(z.string()).nullish().transform((value) => value ?? []),
  bylines: z.array(bylineRaw).nullish().transform((value) => value ?? []),
  creativeCredits: creativeCreditsRaw,
});

const listExtra = {
  duration: z.number().positive().nullish().transform((value) => value ?? undefined), dimensions: text, place: text,
  year: z.number().int().nullish().transform((value) => value ?? undefined),
  imageCount: z.number().nullish().transform((value) => value ?? 0),
  captioned: z.boolean().nullish().transform((value) => value === true),
  hasVideo: z.boolean().nullish().transform((value) => value === true),
  hasAudio: z.boolean().nullish().transform((value) => value === true),
};
const creativeCard = workBase.extend(listExtra).transform(({ bylines, ...item }) => ({ ...item, href: `/works/${item.slug}`, credits: resolveBylines(bylines) }));
export type CreativeCard = z.output<typeof creativeCard>;
export const getOriginalsCreativeList = cache(async () => parseList(creativeCard, await runQuery("originalsCreativeList")));

const creative = workBase.transform(({ bylines, ...item }) => ({ ...item, href: `/works/${item.slug}`, credits: resolveBylines(bylines) }));
const fullWork = workBase.extend({
  images: z.array(z.object({ _key: z.string(), image: optionalImage, caption: text })).nullish().transform((value) => value ?? []),
  video: text, audio: text, captions: text, captionLanguage: text, externalUrl: text, duration: z.number().positive().nullish().transform((value) => value ?? undefined),
  dimensions: text, trackInfo: text, licence: text,
  place: text, year: z.number().int().nullish().transform((value) => value ?? undefined), camera: text, role: text, series: text, videoUrl: text,
  tools: z.array(z.string()).nullish().transform((value) => value ?? []),
  sources: z.array(z.object({ label: z.string(), url: text })).nullish().transform((value) => value ?? []),
  peaks: z.array(z.number()).nullish().transform((value) => value ?? []),
  poster: optionalImage, body: z.unknown().transform(parseBody), transcript: z.unknown().transform(parseBody),
  seoTitle: text, seoDescription: text,
}).transform(({ bylines, ...item }) => ({ ...item, href: `/works/${item.slug}`, credits: resolveBylines(bylines) }));

const collectionBase = z.object({
  id: z.string(), slug, title: z.string(), identifier: text, premise: z.string(), description: text,
  releaseDate: z.string(), ongoing: z.boolean().nullish(), cover: optionalImage,
  creativeCredits: creativeCreditsRaw,
});
const collectionDetail = collectionBase.extend({
  workIds: z.array(z.string()).nullish().transform((value) => value ?? []),
  featuredId: text, composition: text, grouping: z.boolean().nullish(),
  coverPalette: text, headline: text,
  sectionOrder: z.array(z.custom<keyof typeof COLLECTION_SECTIONS>((value) => typeof value === "string" && Object.hasOwn(COLLECTION_SECTIONS, value))).nullish(),
  introduction: z.unknown().transform(parseBody), notes: z.unknown().transform(parseBody),
  seoTitle: text, seoDescription: text,
});

const archiveMedium = z.object({ slug, name: z.string(), description: text });
export const getOriginalsMediums = cache(async () => parseList(archiveMedium, await runQuery("originalsMediums")));

function parseList<T>(schema: z.ZodType<T>, raw: unknown): T[] {
  return Array.isArray(raw) ? raw.flatMap((value) => {
    const result = schema.safeParse(value);
    return result.success ? [result.data] : [];
  }) : [];
}

export const getCreativeWorks = cache(async () => parseList(creative, await runQuery("creativeList")));

export const getCreativeWork = cache(async (slug: string, preview?: PreviewScope) => {
  const fields = `${CREATIVE_PROJECTION}, ${WORK_DETAILS}`;
  const raw = preview?.type === "creativeWork"
    ? await preview.fetch(`{${fields}, "slug": coalesce(slug.current, "draft"), "publishedAt": coalesce(publishedAt, _createdAt)}`)
    : await runQuery("creativeDetail", { slug });
  const result = fullWork.safeParse(raw);
  return result.success ? result.data : null;
});

export const getCollections = cache(async () => parseList(collectionBase, await runQuery("collectionList")));

export const getCollection = cache(async (slug: string, preview?: PreviewScope) => {
  const fields = `${COLLECTION_PROJECTION}, ${COLLECTION_DETAILS}`;
  const raw = preview?.type === "collection"
    ? await preview.fetch(`{${fields}, "slug": coalesce(slug.current, "draft"), "releaseDate": coalesce(releaseDate, string(_createdAt)[0...10])}`)
    : await runQuery("collectionDetail", { slug });
  const result = collectionDetail.safeParse(raw);
  return result.success ? result.data : null;
});

export type CreativeWork = z.output<typeof creative>;
export type Work = (ArticleItem & { format: "article" }) | (PaperItem & { format: "paper" }) | CreativeWork;

export const getPublicWorks = cache(async (): Promise<Work[]> => {
  const [articles, papers, media] = await Promise.all([getArticles(), getPapers(), getCreativeWorks()]);
  return [
    ...articles.map((item) => ({ ...item, format: "article" as const })),
    ...papers.filter((item) => item.published).map((item) => ({ ...item, format: "paper" as const })),
    ...media,
  ].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
});

export async function getIndexedWorkIds(words: string[]) {
  if (!words.length) return [];
  return parseList(z.string(), await runQuery("indexedWorkIds", { words }));
}
