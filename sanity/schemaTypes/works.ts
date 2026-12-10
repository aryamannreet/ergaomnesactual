import { defineArrayMember, defineField, defineType } from "sanity";
import { COLLECTION_SECTIONS, CREATIVE_FORMATS, WORK_REFERENCES } from "../../src/lib/content/formats";
import { branchFields } from "./branch";
import { bodyArray } from "./objects";
import { seoField, slugField, slugHistoryField } from "./shared";
import { releaseMedia } from "../plugins/release-media";

export const medium = defineType({
  name: "medium", title: "Medium", type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (rule) => rule.required() }),
    slugField("name"),
    defineField({ name: "description", type: "text" }),
    defineField({ name: "order", type: "number", validation: (rule) => rule.integer() }),
    defineField({ name: "visible", type: "boolean", initialValue: true }),
    defineField({ name: "originalsSection", title: "List as a section in the Originals archive", type: "boolean", initialValue: false }),
  ],
  preview: { select: { title: "name" } },
});

export const creativeCredit = defineType({
  name: "creativeCredit", title: "Creative credit", type: "object",
  fields: [
    defineField({ name: "person", type: "reference", to: [{ type: "person" }], validation: (rule) => rule.required() }),
    defineField({ name: "role", type: "string", options: { list: ["Author", "Director", "Photographer", "Composer", "Artist", "Designer", "Researcher", "Editor", "Reviewer", "Curator", "Creative director", "Collaborator"] }, validation: (rule) => rule.required() }),
  ],
  preview: { select: { title: "person.displayName", subtitle: "role" } },
});

export const creditField = (group?: string) => defineField({
  name: "creativeCredits", title: "Creative credits", type: "array", group,
  of: [defineArrayMember({ type: "creativeCredit" })],
});

export const mediumField = (group?: string) => defineField({
  name: "medium", title: "Primary medium", type: "reference", group, to: [{ type: "medium" }],
});

const status = defineField({
  name: "status", type: "string", initialValue: "draft",
  options: { list: [{ title: "Draft", value: "draft" }, { title: "Published", value: "published" }] },
  validation: (rule) => rule.required(),
});

export const creativeWork = defineType({
  name: "creativeWork", title: "Creative work", type: "document",
  groups: [{ name: "publishing", title: "Publishing" }, { name: "seo", title: "Search and sharing" }],
  fields: [
    defineField({ name: "title", type: "string", validation: (rule) => rule.required().max(160) }),
    slugField("title"),
    defineField({ name: "description", type: "text", validation: (rule) => rule.required().max(400) }),
    defineField({ name: "format", type: "string", options: { list: Object.entries(CREATIVE_FORMATS).map(([value, title]) => ({ value, title })) }, validation: (rule) => rule.required() }),
    mediumField(),
    defineField({ name: "section", title: "Discipline", type: "reference", to: [{ type: "section" }] }),
    defineField({ name: "tags", type: "array", of: [defineArrayMember({ type: "string" })], options: { layout: "tags" } }),
    defineField({ name: "bylines", title: "Bylines", type: "array", of: [defineArrayMember({ type: "byline" })] }),
    creditField(),
    defineField({ name: "cover", title: "Cover or poster artwork", type: "treatedImage" }),
    defineField({ name: "images", title: "Image series", type: "array", of: [defineArrayMember({
      type: "object", fields: [
        defineField({ name: "artwork", type: "treatedImage", validation: (rule) => rule.required() }),
        defineField({ name: "caption", type: "text" }),
      ],
    })] }),
    defineField({ name: "video", type: "file", options: { accept: "video/mp4,video/webm", sources: [releaseMedia] } }),
    defineField({ name: "audio", type: "file", options: { accept: "audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm", sources: [releaseMedia] } }),
    defineField({ name: "captions", title: "Video captions (WebVTT)", type: "file", options: { accept: "text/vtt,.vtt", sources: [releaseMedia] }, validation: (rule) => rule.custom((value, { document }) => document?.video && !value ? "Upload captions for the video." : true) }),
    defineField({ name: "captionLanguage", type: "string", initialValue: "en", validation: (rule) => rule.regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/) }),
    defineField({ name: "duration", title: "Duration in seconds", type: "number", validation: (rule) => rule.integer().positive() }),
    defineField({ name: "dimensions", type: "string" }),
    defineField({ name: "trackInfo", title: "Track information", type: "text" }),
    defineField({ name: "externalUrl", title: "External HTTPS experience or media link", type: "url", validation: (rule) => rule.uri({ scheme: ["https"] }) }),
    defineField({ name: "licence", type: "string", description: "Shown at the foot of the work. Leave empty to use the site-wide line." }),
    // Added for the Originals templates. All optional, so existing works still validate and render.
    defineField({ name: "poster", title: "Film poster frame", type: "treatedImage", description: "Shown before a film is played, so nothing loads from a video host until the viewer presses play. Falls back to the cover." }),
    defineField({ name: "videoUrl", title: "Video link (YouTube or Vimeo)", type: "url", validation: (rule) => rule.uri({ scheme: ["https"] }), description: "Use instead of uploading a file. It is shown through the provider's privacy-enhanced player." }),
    defineField({ name: "peaks", title: "Waveform data (optional)", type: "array", of: [defineArrayMember({ type: "number" })], description: "Advanced. A list of loudness values for the sound waveform. Leave empty to show a decorative pattern instead." }),
    defineField({ name: "year", type: "number", validation: (rule) => rule.integer().min(1900).max(2100), description: "The year the work was made, if different from the publication year." }),
    defineField({ name: "place", type: "string", description: "Where it was made or photographed." }),
    defineField({ name: "camera", type: "string", description: "Photography only. Camera and lens." }),
    defineField({ name: "role", title: "Role (design)", type: "string", description: "Design case studies only. What the designer did on the project." }),
    defineField({ name: "tools", type: "array", of: [defineArrayMember({ type: "string" })], options: { layout: "tags" }, description: "Design case studies only. Software or materials used." }),
    defineField({ name: "series", type: "string", description: "Name of the series or project this work belongs to." }),
    defineField({ name: "sources", title: "Sources (research)", type: "array", of: [defineArrayMember({ type: "object", fields: [
      defineField({ name: "label", type: "string", validation: (rule) => rule.required() }),
      defineField({ name: "url", type: "url", validation: (rule) => rule.uri({ scheme: ["https"] }) }),
    ], preview: { select: { title: "label", subtitle: "url" } } })], description: "Shown as a Sources list on research works." }),
    bodyArray("body", "Context and writing"),
    bodyArray("transcript", "Transcript"),
    ...branchFields("publishing"),
    status,
    defineField({ name: "publishedAt", type: "datetime", validation: (rule) => rule.custom((value, { document }) => document?.status === "published" && !value ? "Set the publication date." : true) }),
    seoField(),
    slugHistoryField("seo"),
  ],
  preview: { select: { title: "title", subtitle: "format", media: "cover.image" } },
});

export const collection = defineType({
  name: "collection", title: "Collection", type: "document",
  groups: [{ name: "seo", title: "Search and sharing" }],
  fields: [
    defineField({ name: "title", type: "string", validation: (rule) => rule.required() }),
    slugField("title"),
    defineField({ name: "identifier", title: "Collection identifier", type: "string" }),
    defineField({ name: "premise", type: "text", validation: (rule) => rule.required() }),
    defineField({ name: "description", type: "text" }),
    bodyArray("introduction", "Curatorial introduction"),
    bodyArray("notes", "Curatorial notes"),
    defineField({ name: "cover", type: "treatedImage" }),
    defineField({ name: "works", title: "Works (in display order)", type: "array", of: [defineArrayMember({ type: "reference", to: WORK_REFERENCES })], validation: (rule) => rule.unique() }),
    defineField({ name: "featuredWork", type: "reference", to: WORK_REFERENCES }),
    creditField(),
    defineField({ name: "releaseDate", type: "date", validation: (rule) => rule.custom((value, { document }) => document?.status === "published" && !value ? "Set the release date." : true) }),
    status,
    defineField({ name: "ongoing", type: "boolean", initialValue: false }),
    defineField({ name: "composition", type: "string", options: { list: [{ title: "Text first", value: "text-first" }, { title: "Artwork first", value: "art-first" }] }, initialValue: "text-first" }),
    defineField({ name: "coverPalette", title: "Hero palette", type: "string", options: { list: [{ title: "Ground", value: "ground" }, { title: "Slab", value: "slab" }] } }),
    defineField({ name: "headline", title: "Hero typography", type: "string", options: { list: [{ title: "Display", value: "display" }, { title: "Editorial headline", value: "editorial" }] } }),
    defineField({
      name: "sectionOrder", title: "Sections in display order", type: "array", of: [defineArrayMember({ type: "string" })],
      options: { list: Object.entries(COLLECTION_SECTIONS).map(([value, title]) => ({ title, value })) },
      validation: (rule) => rule.unique(),
    }),
    defineField({ name: "grouping", title: "Group works by branch", type: "boolean", initialValue: false }),
    seoField(),
    slugHistoryField("seo"),
  ],
  preview: { select: { title: "title", subtitle: "status", media: "cover.image" } },
});
