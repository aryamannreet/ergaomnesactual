import { defineArrayMember, defineField, defineType } from "sanity";
import { safeHref } from "../../src/lib/safe/href";
import { TREATMENT_OPTIONS } from "./shared";

export const seoFields = defineType({
  name: "seoFields",
  title: "Search and sharing",
  type: "object",
  fields: [
    defineField({ name: "title", title: "Title for search engines", type: "string", validation: (Rule) => Rule.max(70) }),
    defineField({ name: "description", title: "Description", type: "text", rows: 3, validation: (Rule) => Rule.max(160) }),
    defineField({ name: "shareImage", title: "Share image", type: "image", description: "1200 x 630. Leave empty to use the generated card." }),
  ],
});

/** Image with the fields every public image needs. Alt text is required whenever an image is present. */
export const treatedImage = defineType({
  name: "treatedImage",
  title: "Image",
  type: "object",
  fields: [
    defineField({ name: "image", title: "Image file", type: "image", options: { hotspot: true }, validation: (Rule) => Rule.required() }),
    defineField({ name: "alt", title: "Alt text", type: "string", description: "Say what the image shows, not what it means.", validation: (Rule) => Rule.required().max(200) }),
    defineField({ name: "credit", title: "Credit", type: "string", description: "Photographer or source.", validation: (Rule) => Rule.required() }),
    defineField({ name: "licence", title: "Licence (kept on file, not shown)", type: "string" }),
    defineField({ name: "treatment", title: "Look", type: "string", options: { list: TREATMENT_OPTIONS, layout: "radio" }, initialValue: "mono" }),
  ],
  preview: { select: { title: "alt", subtitle: "credit", media: "image" } },
});

/** One credited author. Anonymous bylines hold no person at all. */
export const byline = defineType({
  name: "byline",
  title: "Credit",
  type: "object",
  fields: [
    defineField({
      name: "creditMode", title: "How is this person credited?", type: "string",
      options: { list: [{ title: "Real name", value: "real" }, { title: "Pen name", value: "pen" }, { title: "Anonymous contributor", value: "anonymous" }], layout: "radio" },
      initialValue: "real", validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "person", title: "Profile", type: "reference", to: [{ type: "person" }],
      description: "Pick the public profile. It never shows anything but what is on that profile.",
      hidden: ({ parent }) => parent?.creditMode === "anonymous",
      options: { filter: ({ parent }) => ({ filter: "kind == $kind", params: { kind: (parent as { creditMode?: string })?.creditMode === "pen" ? "pen" : "real" } }) },
      validation: (Rule) =>
        Rule.custom((v, ctx) => {
          const mode = (ctx.parent as { creditMode?: string } | undefined)?.creditMode;
          if (mode === "anonymous") return v ? "Anonymous credits must not link to a profile. Clear this field." : true;
          return v ? true : "Choose the public profile for this credit.";
        }),
    }),
    defineField({ name: "role", title: "Role on this piece", type: "string", description: "For example Author, Co-author, Translator." }),
  ],
  preview: { select: { mode: "creditMode", name: "person.displayName" }, prepare: ({ mode, name }) => ({ title: mode === "anonymous" ? "Anonymous contributor" : name ?? "(choose a profile)", subtitle: mode }) },
});

/* ---------- Portable Text pieces ---------- */
export const pullQuote = defineType({
  name: "pullQuote",
  title: "Pull quote",
  type: "object",
  fields: [
    defineField({ name: "quote", title: "Quote", type: "text", rows: 3, description: "Must appear in the text unchanged.", validation: (Rule) => Rule.required().max(220) }),
    defineField({ name: "highlight", title: "Highlighted phrase", type: "string", description: "One phrase from the quote, shown with the yellow mark.", validation: (Rule) => Rule.custom((v, ctx) => { const q = (ctx.parent as { quote?: string })?.quote ?? ""; return !v || q.includes(v) ? true : "The highlight must be part of the quote."; }) }),
    defineField({ name: "attribution", title: "Attribution", type: "string" }),
  ],
  preview: { select: { title: "quote" } },
});

export const bodyTable = defineType({
  name: "bodyTable",
  title: "Table",
  type: "object",
  fields: [
    defineField({ name: "caption", title: "Caption", type: "string" }),
    defineField({
      name: "rows", title: "Rows (first row is the header)", type: "array",
      of: [defineArrayMember({ type: "object", name: "tableRow", fields: [defineField({ name: "cells", title: "Cells", type: "array", of: [defineArrayMember({ type: "string" })] })], preview: { select: { c: "cells" }, prepare: ({ c }) => ({ title: (c ?? []).join(" | ") }) } })],
      validation: (Rule) => Rule.required().min(2),
    }),
  ],
  preview: { select: { title: "caption" }, prepare: ({ title }) => ({ title: title ?? "Table" }) },
});

/** The article/paper body. Marks reference the shared glossary and citation records. */
export const bodyArray = (name = "body", title = "Body") =>
  defineField({
    name, title, type: "array",
    of: [
      defineArrayMember({
        type: "block",
        styles: [{ title: "Paragraph", value: "normal" }, { title: "Heading", value: "h2" }, { title: "Subheading", value: "h3" }, { title: "Quote", value: "blockquote" }],
        lists: [{ title: "Bullets", value: "bullet" }, { title: "Numbered", value: "number" }],
        marks: {
          decorators: [{ title: "Bold", value: "strong" }, { title: "Italic", value: "em" }],
          annotations: [
            { name: "link", type: "object", title: "Link", fields: [defineField({ name: "href", type: "string", title: "Address", validation: (Rule) => Rule.required().custom((v) => (v && safeHref(v) !== "#" ? true : "Use https://, mailto: or a page starting with /.")) })] },
            { name: "glossedTerm", type: "object", title: "Explained term (margin note)", fields: [defineField({ name: "term", type: "reference", to: [{ type: "glossaryTerm" }], title: "Glossary term", validation: (Rule) => Rule.required() })] },
            { name: "citationRef", type: "object", title: "Citation number", fields: [defineField({ name: "citation", type: "reference", to: [{ type: "citation" }], title: "Citation", validation: (Rule) => Rule.required() })] },
          ],
        },
      }),
      defineArrayMember({ type: "pullQuote" }),
      defineArrayMember({ type: "bodyTable" }),
      defineArrayMember({ type: "treatedImage" }),
    ],
  });

export const sharedObjects = [seoFields, treatedImage, byline, pullQuote, bodyTable];
