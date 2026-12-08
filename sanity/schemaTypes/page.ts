import { defineArrayMember, defineField, defineType } from "sanity";
import { safeHref } from "../../src/lib/safe/href";
import { EMBED_HOSTS, embedAllowed } from "../../src/lib/embed-hosts";
import { validatePageSlug } from "../../src/lib/reserved-slugs";
import { seoField, slugHistoryField } from "./shared";
import { bodyArray } from "./objects";

const link = (Rule: import("sanity").StringRule) => Rule.custom((v) => (!v || safeHref(v) !== "#" ? true : "Use a page on this site (starts with /), an https:// address or a mailto: link."));
const heading = defineField({ name: "heading", title: "Heading", type: "string" });
const NOTICE_LIST = [{ title: "Correction", value: "correction" }, { title: "Editor's note", value: "editors-note" }, { title: "Disclosure", value: "disclosure" }, { title: "Disclaimer", value: "disclaimer" }];

const block = (name: string, title: string, fields: ReturnType<typeof defineField>[], previewTitle = "heading") =>
  defineType({ name, title, type: "object", fields, preview: { select: { title: previewTitle }, prepare: ({ title: t }) => ({ title: t || title, subtitle: title }) } });

const hero = block("hero", "Hero", [
  defineField({ name: "eyebrow", title: "Small label", type: "string" }), heading,
  defineField({ name: "lede", title: "Lede", type: "text", rows: 3 }),
  defineField({ name: "label", title: "Button label", type: "string" }),
  defineField({ name: "href", title: "Button goes to", type: "string", validation: link }),
]);
const richText = block("richText", "Rich text", [bodyArray("body", "Text")], "");
const imageBlock = block("imageBlock", "Image", [
  defineField({ name: "image", title: "Image file", type: "image", options: { hotspot: true }, validation: (Rule) => Rule.required() }),
  defineField({ name: "alt", title: "Alt text", type: "string", validation: (Rule) => Rule.required() }),
  defineField({ name: "credit", title: "Credit", type: "string", validation: (Rule) => Rule.required() }),
  defineField({ name: "caption", title: "Caption", type: "string" }),
  defineField({ name: "treatment", title: "Look", type: "string", options: { list: ["mono", "halftone", "red", "mark"] }, initialValue: "mono" }),
], "alt");
const columns = block("columns", "Two columns", [heading, bodyArray("left", "Left column"), bodyArray("right", "Right column")]);
const faq = block("faq", "FAQ", [heading, defineField({
  name: "items", title: "Questions", type: "array",
  of: [defineArrayMember({ type: "object", name: "faqItem", fields: [defineField({ name: "question", title: "Question", type: "string", validation: (Rule) => Rule.required() }), bodyArray("answer", "Answer")], preview: { select: { title: "question" } } })],
})]);
const teamList = block("teamList", "Team grid", [heading, defineField({ name: "tiers", title: "Show these groups", type: "array", of: [defineArrayMember({ type: "string" })], options: { list: [{ title: "Founding team", value: "core" }, { title: "Editors and leads", value: "editor" }, { title: "Advisers", value: "adviser" }] }, initialValue: ["core", "editor"] })]);
const articleList = block("articleList", "Article list", [
  heading,
  defineField({ name: "mode", title: "Which pieces", type: "string", options: { list: [{ title: "Newest", value: "latest" }, { title: "Newest in a section", value: "section" }, { title: "Pick by hand", value: "manual" }], layout: "radio" }, initialValue: "latest" }),
  defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }], hidden: ({ parent }) => parent?.mode !== "section" }),
  defineField({ name: "manual", title: "Pieces", type: "array", of: [defineArrayMember({ type: "reference", to: [{ type: "article" }] })], hidden: ({ parent }) => parent?.mode !== "manual" }),
  defineField({ name: "count", title: "How many", type: "number", initialValue: 3, validation: (Rule) => Rule.min(1).max(12) }),
]);
const galleryStrip = block("galleryStrip", "Gallery strip", [heading, defineField({ name: "count", title: "How many", type: "number", initialValue: 4, validation: (Rule) => Rule.min(1).max(8) })]);
const newsletter = block("newsletter", "Newsletter signup", [heading, defineField({ name: "text", title: "Text", type: "text", rows: 2 }), defineField({ name: "label", title: "Button label", type: "string" })]);
const callToAction = block("callToAction", "Call to action", [heading, defineField({ name: "text", title: "Text", type: "text", rows: 3 }), defineField({ name: "label", title: "Button label", type: "string", validation: (Rule) => Rule.required() }), defineField({ name: "href", title: "Button goes to", type: "string", validation: (Rule) => Rule.required().custom((v) => (v && safeHref(v) !== "#" ? true : "Use a page on this site, an https:// address or a mailto: link.")) })]);
const tableBlock = block("tableBlock", "Table", [
  defineField({ name: "caption", title: "Caption", type: "string" }),
  defineField({ name: "header", title: "Column headings", type: "array", of: [defineArrayMember({ type: "string" })] }),
  defineField({ name: "rows", title: "Rows", type: "array", of: [defineArrayMember({ type: "object", name: "pageTableRow", fields: [defineField({ name: "cells", title: "Cells", type: "array", of: [defineArrayMember({ type: "string" })] })], preview: { select: { c: "cells" }, prepare: ({ c }) => ({ title: (c ?? []).join(" | ") }) } })] }),
], "caption");
const embed = block("embed", "Embed", [
  defineField({ name: "embedUrl", title: "Address", type: "url", description: `Allowed sites: ${EMBED_HOSTS.join(", ")}.`, validation: (Rule) => Rule.required().uri({ scheme: ["https"] }).custom((v) => (v && embedAllowed(v) ? true : "That site is not on the allowed list.")) }),
  defineField({ name: "embedTitle", title: "Title (describes the embed for screen readers)", type: "string", validation: (Rule) => Rule.required() }),
  defineField({ name: "caption", title: "Caption", type: "string" }),
], "embedTitle");
const noticeBlock = block("noticeBlock", "Notice", [
  defineField({ name: "kind", title: "Kind", type: "string", options: { list: NOTICE_LIST }, initialValue: "editors-note" }),
  defineField({ name: "date", title: "Date", type: "date" }),
  defineField({ name: "text", title: "Text", type: "text", rows: 3, validation: (Rule) => Rule.required() }),
], "text");
const divider = block("divider", "Divider", [defineField({ name: "label", title: "Label (optional)", type: "string" })], "label");

export const pageBlocks = [hero, richText, imageBlock, columns, faq, teamList, articleList, galleryStrip, newsletter, callToAction, tableBlock, embed, noticeBlock, divider];

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "settings", title: "Settings" }, { name: "seo", title: "Search and sharing" }],
  fields: [
    defineField({ name: "title", title: "Title", type: "string", group: "content", validation: (Rule) => Rule.required() }),
    defineField({ name: "slug", title: "Web address", type: "slug", group: "content", options: { source: "title", maxLength: 60 }, description: "For example privacy-policy. Pages the site already uses (writing, team, studio and so on) cannot be reused.", validation: (Rule) => Rule.required().custom((v) => validatePageSlug(v?.current)) }),
    defineField({
      name: "blocks", title: "Blocks", type: "array", group: "content",
      description: "Build the page from blocks. Drag to reorder.",
      of: [...pageBlocks.map((t) => defineArrayMember({ type: t.name })), defineArrayMember({ type: "pullQuote" })],
    }),
    defineField({ name: "status", title: "Status", type: "string", group: "settings", options: { list: [{ title: "Draft", value: "draft" }, { title: "In review", value: "in-review" }, { title: "Scheduled", value: "scheduled" }, { title: "Published", value: "published" }], layout: "radio" }, initialValue: "draft" }),
    defineField({ name: "themeOverride", title: "Theme for this page", type: "string", group: "settings", options: { list: [{ title: "Visitor's choice", value: "none" }, { title: "Always Concrete", value: "concrete" }, { title: "Always Night", value: "night" }] }, initialValue: "none" }),
    defineField({ name: "lastUpdatedDate", title: "Last updated (shown on legal pages)", type: "date", group: "settings" }),
    seoField(),
    slugHistoryField("seo"),
  ],
  preview: { select: { title: "title", subtitle: "slug.current" } },
});
