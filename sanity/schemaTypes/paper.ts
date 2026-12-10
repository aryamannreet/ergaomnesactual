import { defineArrayMember, defineField, defineType } from "sanity";
import { bodyArray } from "./objects";
import { branchFields } from "./branch";
import { creditField, mediumField } from "./works";
import { seoField, slugField, slugHistoryField, workflowFields } from "./shared";

const step = defineType({
  name: "statusStep", title: "Status step", type: "object",
  fields: [
    defineField({ name: "step", title: "Step", type: "string", options: { list: [{ title: "Submitted", value: "submitted" }, { title: "Under review", value: "under-review" }, { title: "Revised", value: "revised" }, { title: "Published", value: "published" }] }, validation: (Rule) => Rule.required() }),
    defineField({ name: "date", title: "Date", type: "date", validation: (Rule) => Rule.required() }),
    defineField({ name: "note", title: "Note (public)", type: "string" }),
  ],
  preview: { select: { title: "step", subtitle: "date" } },
});

const version = defineType({
  name: "paperVersion", title: "Version", type: "object",
  fields: [
    defineField({ name: "number", title: "Version number", type: "number", validation: (Rule) => Rule.required().integer().min(1) }),
    defineField({ name: "date", title: "Date", type: "date", validation: (Rule) => Rule.required() }),
    defineField({ name: "changeNote", title: "What changed", type: "text", rows: 2, validation: (Rule) => Rule.required() }),
  ],
  preview: { select: { title: "number", subtitle: "changeNote" }, prepare: ({ title, subtitle }) => ({ title: `Version ${title}`, subtitle }) },
});

export const paper = defineType({
  name: "paper",
  title: "Paper",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }, { name: "review", title: "Review and versions" }, { name: "publishing", title: "Publishing" }, { name: "seo", title: "Search and sharing" }],
  fields: [
    defineField({ name: "title", title: "Title", type: "string", group: "content", validation: (Rule) => Rule.required().max(160) }),
    slugField("title", "content"),
    defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }], group: "content", validation: (Rule) => Rule.required() }),
    defineField({ name: "bylines", title: "Authors", type: "array", of: [defineArrayMember({ type: "byline" })], group: "content", validation: (Rule) => Rule.required().min(1) }),
    ...branchFields("publishing"),
    mediumField("content"),
    creditField("content"),
    defineField({ name: "abstract", title: "Abstract", type: "text", rows: 8, group: "content", validation: (Rule) => Rule.required().max(2000) }),
    defineField({ name: "keywords", title: "Keywords", type: "array", of: [defineArrayMember({ type: "string" })], options: { layout: "tags" }, group: "content" }),
    bodyArray("body", "Body"),
    defineField({ name: "citations", title: "References not cited inline", type: "array", group: "content", of: [defineArrayMember({ type: "reference", to: [{ type: "citation" }] })] }),
    defineField({ name: "pdf", title: "PDF", type: "file", group: "content", options: { accept: "application/pdf" }, description: "Metadata is stripped before publication. Do not upload a file that carries your name in its properties." }),
    defineField({ name: "licence", title: "Licence", type: "string", group: "content", initialValue: "Author keeps copyright; non-exclusive licence to Erga Omnes." }),
    defineField({ name: "doi", title: "DOI", type: "string", group: "content", description: "Only once a repository has issued one.", validation: (Rule) => Rule.regex(/^10\.\d{4,9}\/\S+$/, { name: "doi" }).warning("A DOI looks like 10.1234/abcd.") }),
    defineField({ name: "statusTrail", title: "Status trail (public)", type: "array", of: [defineArrayMember({ type: "statusStep" })], group: "review", description: "Every change here is public. Add a step; never rewrite an old one." }),
    defineField({ name: "versions", title: "Versions", type: "array", of: [defineArrayMember({ type: "paperVersion" })], group: "review", description: "A new version never replaces the old one: add an entry and describe the change." }),
    defineField({ name: "publicPipeline", title: "List publicly while under review", type: "boolean", group: "review", initialValue: false, description: "Only the abstract and status trail are public until the paper is Published." }),
    defineField({ name: "submittedAt", title: "Submitted on", type: "date", group: "review" }),
    ...workflowFields("publishing"),
    seoField(),
    slugHistoryField("seo"),
  ],
  preview: { select: { title: "title", status: "status" }, prepare: ({ title, status }) => ({ title, subtitle: status }) },
});

export const paperObjects = [step, version];
