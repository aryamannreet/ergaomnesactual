import { defineArrayMember, defineField } from "sanity";
import { WORKFLOW } from "../../src/lib/auth/roles";

export const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
export const PHONE_RE = /\+?\d[\d\s().-]{7,}\d/;

/** Public profile text must never carry contact details. */
export const noContactDetails = (v: unknown) =>
  typeof v === "string" && (EMAIL_RE.test(v) || PHONE_RE.test(v)) ? "Remove the email address or phone number. Public profiles never carry contact details." : true;

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const STATUS_TITLES: Record<(typeof WORKFLOW)[number], string> = {
  draft: "Draft", "in-edit": "In edit", "fact-check": "Fact-check", ready: "Ready", scheduled: "Scheduled", published: "Published",
};

/** Workflow fields shared by articles and papers. Moving to Scheduled/Published is limited by role in actions.ts. */
export const workflowFields = (group?: string) => [
  defineField({
    name: "status", title: "Stage", type: "string", group,
    options: { list: WORKFLOW.map((w) => ({ title: STATUS_TITLES[w], value: w })), layout: "radio" },
    initialValue: "draft", validation: (Rule) => Rule.required(),
  }),
  defineField({ name: "publishAt", title: "Publish on (date)", type: "date", group, description: "A reminder only. Nothing publishes automatically yet: on this date, an editor moves the stage to Published.", hidden: ({ document }) => document?.status !== "scheduled" }),
  defineField({
    name: "publishedAt", title: "Published at", type: "datetime", group,
    description: "Shown to readers as the date of the piece.",
    validation: (Rule) => Rule.custom((v, ctx) => (ctx.document?.status === "published" && !v ? "A published piece needs a publish date." : true)),
  }),
  defineField({ name: "updatedAt", title: "Last substantive update", type: "datetime", group, description: "Set this when you change the text. For corrections, add a Notice instead; never edit silently." }),
  defineField({ name: "ownerUserId", title: "Owner (Studio user id)", type: "string", group, readOnly: true, hidden: true }),
];

export const slugField = (source = "title", group?: string) =>
  defineField({ name: "slug", title: "Web address", type: "slug", group, options: { source, maxLength: 80 }, validation: (Rule) => Rule.required() });

export const slugHistoryField = (group?: string) =>
  defineField({ name: "slugHistory", title: "Earlier web addresses", type: "array", group, of: [defineArrayMember({ type: "string" })], description: "Old addresses redirect here. Add the old one when you change the web address.", options: { layout: "tags" } });

export const seoField = (group = "seo") =>
  defineField({ name: "seo", title: "Search and sharing", type: "seoFields", group });

export const TREATMENT_OPTIONS = [
  { title: "Mono (default)", value: "mono" },
  { title: "Halftone", value: "halftone" },
  { title: "Red overprint", value: "red" },
  { title: "Mark crop", value: "mark" },
];
