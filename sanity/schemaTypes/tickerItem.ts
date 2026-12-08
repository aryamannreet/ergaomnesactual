import { defineField, defineType } from "sanity";
import { safeHref } from "../../src/lib/safe/href";

export const tickerItem = defineType({
  name: "tickerItem",
  title: "Ticker item",
  type: "document",
  fields: [
    defineField({
      name: "text",
      title: "Citation text",
      type: "string",
      description: "A real citation from a recent piece, for example: Rome Statute art. 8.",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "link",
      title: "Link (optional)",
      type: "string",
      description: "A page on this site (starts with /) or an https address.",
      validation: (Rule) => Rule.custom((v) => (!v || safeHref(v) !== "#" ? true : "Use a path starting with / or an https:// address.")),
    }),
    defineField({ name: "expiresAt", title: "Hide after", type: "datetime" }),
    defineField({ name: "order", title: "Order", type: "number", initialValue: 100 }),
    defineField({
      name: "source",
      title: "Source",
      type: "string",
      options: { list: [{ title: "Added by hand", value: "manual" }, { title: "From a citation", value: "auto-from-citation" }] },
      initialValue: "manual",
      readOnly: true,
    }),
  ],
  preview: { select: { title: "text", subtitle: "link" } },
});
