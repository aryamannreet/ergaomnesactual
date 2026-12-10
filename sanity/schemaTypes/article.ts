import { defineArrayMember, defineField, defineType } from "sanity";
import { bodyArray } from "./objects";
import { branchFields } from "./branch";
import { creditField, mediumField } from "./works";
import { seoField, slugField, slugHistoryField, workflowFields } from "./shared";

export const article = defineType({
  name: "article",
  title: "Article",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "credits", title: "Credits and notes" }, { name: "checks", title: "Checks" }, { name: "publishing", title: "Publishing" }, { name: "seo", title: "Search and sharing" }],
  fields: [
    defineField({ name: "title", title: "Title", type: "string", group: "content", validation: (Rule) => Rule.required().max(110) }),
    slugField("title", "content"),
    defineField({ name: "label", title: "Label", type: "string", group: "content", options: { list: [{ title: "Explainer", value: "explainer" }, { title: "Analysis", value: "analysis" }, { title: "Opinion", value: "opinion" }, { title: "Guide", value: "guide" }], layout: "radio" }, validation: (Rule) => Rule.required() }),
    defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }], group: "content", validation: (Rule) => Rule.required() }),
    defineField({ name: "lede", title: "Lede", type: "text", rows: 3, group: "content", description: "One or two sentences under the title.", validation: (Rule) => Rule.required().max(280) }),
    defineField({ name: "heroImage", title: "Hero image", type: "treatedImage", group: "content" }),
    bodyArray("body", "Body"),
    defineField({ name: "bylines", title: "Credits", type: "array", of: [defineArrayMember({ type: "byline" })], group: "credits", validation: (Rule) => Rule.required().min(1) }),
    ...branchFields("publishing"),
    mediumField("content"),
    creditField("credits"),
    defineField({ name: "citations", title: "Sources listed in The record", type: "array", group: "credits", of: [defineArrayMember({ type: "reference", to: [{ type: "citation" }] })], description: "Sources cited in the text are added automatically. List extra background sources here." }),
    defineField({ name: "disclosure", title: "Disclosure", type: "text", rows: 2, group: "credits", description: "Any link between the author and the subject." }),
    defineField({ name: "nothingToDisclose", title: "Nothing to disclose", type: "boolean", group: "credits", initialValue: false }),
    defineField({ name: "related", title: "Related pieces (optional)", type: "array", group: "credits", of: [defineArrayMember({ type: "reference", to: [{ type: "article" }] })], description: "Leave empty to pick related pieces automatically." }),
    defineField({ name: "featured", title: "Featured on the home page", type: "boolean", group: "publishing", initialValue: false }),
    defineField({ name: "commentsOpen", title: "Comments open", type: "boolean", group: "publishing", initialValue: false, readOnly: true, description: "Comments are not available yet." }),
    defineField({
      name: "checklist", title: "Fact-check", type: "object", group: "checks",
      fields: [
        defineField({ name: "sourcesChecked", title: "Every source opened and checked", type: "boolean", initialValue: false }),
        defineField({ name: "quotesChecked", title: "Quotes checked against the source", type: "boolean", initialValue: false }),
        defineField({ name: "legalReview", title: "Legal review done where needed", type: "boolean", initialValue: false }),
        defineField({ name: "factCheckedAt", title: "Checked on", type: "date" }),
        defineField({ name: "secondReader", title: "Second reader", type: "reference", to: [{ type: "person" }] }),
      ],
    }),
    ...workflowFields("publishing"),
    seoField(),
    slugHistoryField("seo"),
  ],
  orderings: [{ title: "Newest first", name: "newest", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title", status: "status", label: "label", media: "heroImage.image" }, prepare: ({ title, status, label, media }) => ({ title, subtitle: `${label ?? ""} · ${status ?? ""}`, media }) },
});
