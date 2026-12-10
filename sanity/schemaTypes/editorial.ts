import { defineField, defineType } from "sanity";
import { safeHref } from "../../src/lib/safe/href";
import { wordCount } from "./shared";

export const section = defineType({
  name: "section", title: "Section", type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "string", validation: (Rule) => Rule.required().max(40) }),
    defineField({ name: "slug", title: "Web address", type: "slug", options: { source: "name" }, validation: (Rule) => Rule.required() }),
    defineField({ name: "description", title: "Description", type: "text", rows: 2 }),
    defineField({ name: "order", title: "Order", type: "number", initialValue: 100 }),
  ],
  preview: { select: { title: "name", subtitle: "description" } },
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
});

export const glossaryTerm = defineType({
  name: "glossaryTerm", title: "Glossary term", type: "document",
  fields: [
    defineField({ name: "term", title: "Term", type: "string", validation: (Rule) => Rule.required().max(80) }),
    defineField({ name: "slug", title: "Web address", type: "slug", options: { source: "term" }, validation: (Rule) => Rule.required() }),
    defineField({ name: "definition", title: "Plain-language definition", type: "text", rows: 3, description: "30 words at most.", validation: (Rule) => Rule.required().custom((v) => (typeof v === "string" && wordCount(v) > 30 ? `${wordCount(v)} words. Shorten it to 30 or fewer.` : true)) }),
    defineField({ name: "source", title: "Source of the definition", type: "string" }),
    defineField({ name: "reviewedBy", title: "Reviewed by", type: "reference", to: [{ type: "person" }] }),
    defineField({ name: "reviewedAt", title: "Reviewed on", type: "date" }),
  ],
  preview: { select: { title: "term", subtitle: "definition" } },
});

export const citation = defineType({
  name: "citation", title: "Citation", type: "document",
  fields: [
    defineField({ name: "type", title: "Type", type: "string", options: { list: ["court", "statute", "treaty", "resolution", "report", "article", "interview", "other"] }, validation: (Rule) => Rule.required() }),
    defineField({ name: "source", title: "Source", type: "text", rows: 2, description: "For example: Statute of the ICJ, art. 41.", validation: (Rule) => Rule.required() }),
    defineField({ name: "pinpoint", title: "Pinpoint (paragraph or article)", type: "string" }),
    defineField({ name: "url", title: "Link", type: "url", validation: (Rule) => Rule.uri({ scheme: ["https"] }) }),
    defineField({ name: "archivedUrl", title: "Archived copy", type: "url", validation: (Rule) => Rule.uri({ scheme: ["https"] }) }),
    defineField({ name: "accessDate", title: "Date accessed", type: "date" }),
    defineField({
      name: "notAvailableOnline", title: "Not available online", type: "boolean", initialValue: false,
      validation: (Rule) => Rule.custom((v, ctx) => { const d = ctx.document as { url?: string; archivedUrl?: string }; return !v && !d?.url && !d?.archivedUrl ? "Add a link or an archived copy, or tick Not available online." : true; }),
    }),
  ],
  preview: { select: { title: "source", subtitle: "type" } },
});

/** Corrections append: a correction Notice is created, never edited into the text. Edit/delete guards on the server arrive in Stage 5. */
export const notice = defineType({
  name: "notice", title: "Notice", type: "document",
  fields: [
    defineField({ name: "kind", title: "Kind", type: "string", options: { list: [{ title: "Correction", value: "correction" }, { title: "Editor's note", value: "editors-note" }, { title: "Disclosure", value: "disclosure" }, { title: "Disclaimer", value: "disclaimer" }] }, validation: (Rule) => Rule.required() }),
    defineField({ name: "target", title: "Applies to", type: "reference", to: [{ type: "article" }, { type: "paper" }], validation: (Rule) => Rule.required() }),
    defineField({ name: "date", title: "Date", type: "date", validation: (Rule) => Rule.custom((v, ctx) => (ctx.document?.kind === "correction" && !v ? "A correction needs a date." : true)) }),
    defineField({ name: "text", title: "Text", type: "text", rows: 4, description: "Say what was wrong and what it now says. Plain text.", validation: (Rule) => Rule.required().max(800) }),
    defineField({ name: "amendment", title: "Kind of change", type: "string", options: { list: [{ title: "Typographical", value: "typographical" }, { title: "Material amendment", value: "material" }] }, hidden: ({ document }) => document?.kind !== "correction" }),
    defineField({ name: "version", title: "Resulting version", type: "string", hidden: ({ document }) => document?.kind !== "correction" }),
    defineField({ name: "responsibleEditor", title: "Responsible editor", type: "reference", to: [{ type: "person" }], description: "Display names appear only with profile consent." }),
    defineField({ name: "showAtTop", title: "Show at the top of the piece", type: "boolean", initialValue: true, description: "Shown above the title while the change is fresh; it always stays in the corrections log." }),
    defineField({ name: "createdBy", title: "Created by", type: "string", readOnly: true, hidden: true }),
  ],
  preview: { select: { title: "text", subtitle: "kind" } },
});

export const event = defineType({
  name: "event", title: "Event", type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (Rule) => Rule.required() }),
    defineField({ name: "slug", title: "Web address", type: "slug", options: { source: "title" }, validation: (Rule) => Rule.required() }),
    defineField({ name: "date", title: "Date and time", type: "datetime", validation: (Rule) => Rule.required() }),
    defineField({ name: "place", title: "Place", type: "string" }),
    defineField({ name: "link", title: "Link", type: "url", validation: (Rule) => Rule.uri({ scheme: ["https"] }) }),
    defineField({ name: "description", title: "Description", type: "text", rows: 4 }),
    defineField({ name: "featured", title: "Featured", type: "boolean", initialValue: false }),
  ],
  preview: { select: { title: "title", subtitle: "date" } },
});

export const redirect = defineType({
  name: "redirect", title: "Redirect", type: "document",
  fields: [
    defineField({ name: "from", title: "From (path)", type: "string", description: "For example /old-address", validation: (Rule) => Rule.required().regex(/^\/[^\s]*$/, { name: "path" }) }),
    defineField({ name: "to", title: "To", type: "string", validation: (Rule) => Rule.required().custom((v) => (v && safeHref(v) !== "#" ? true : "Use a path starting with / or an https:// address.")) }),
    defineField({ name: "permanent", title: "Permanent", type: "boolean", initialValue: true }),
  ],
  preview: { select: { title: "from", subtitle: "to" } },
});
