import { defineField, defineType } from "sanity";

/** Peer review record. Comments are internal unless the author allows publication. No Identity link. */
export const review = defineType({
  name: "review",
  title: "Review",
  type: "document",
  fields: [
    defineField({ name: "paper", title: "Paper", type: "reference", to: [{ type: "paper" }], validation: (Rule) => Rule.required() }),
    defineField({ name: "reviewerPerson", title: "Reviewer (public profile)", type: "reference", to: [{ type: "person" }] }),
    defineField({ name: "reviewerName", title: "Reviewer (credit name)", type: "string", description: "Use when the reviewer has no profile. Public name only.", validation: (Rule) => Rule.custom((v, ctx) => (v || (ctx.document as { reviewerPerson?: unknown })?.reviewerPerson ? true : "Choose a profile or enter a credit name.")) }),
    defineField({ name: "status", title: "Status", type: "string", options: { list: ["invited", "in-review", "submitted", "declined"] }, initialValue: "invited" }),
    defineField({ name: "comments", title: "Comments", type: "text", rows: 8, description: "Internal unless you tick the box below." }),
    defineField({ name: "publishComments", title: "Publish comments (author has agreed)", type: "boolean", initialValue: false }),
    defineField({ name: "creditReviewer", title: "Credit the reviewer on the paper page", type: "boolean", initialValue: false }),
  ],
  preview: { select: { title: "paper.title", subtitle: "status" } },
});
