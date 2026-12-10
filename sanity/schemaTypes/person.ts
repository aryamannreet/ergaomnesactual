import { defineArrayMember, defineField, defineType } from "sanity";
import { safeHref } from "../../src/lib/safe/href";
import { noContactDetails } from "./shared";

const sentences = (s: string) => (s.match(/[.!?](\s|$)/g) ?? []).length || (s.trim() ? 1 : 0);

/** PUBLIC profile only. Real names behind pen names, emails, phones and student ids live elsewhere (the vault). */
export const person = defineType({
  name: "person",
  title: "Person (public profile)",
  type: "document",
  fields: [
    defineField({ name: "displayName", title: "Name shown to readers", type: "string", validation: (Rule) => Rule.required().max(60).custom(noContactDetails) }),
    defineField({ name: "kind", title: "Real name or pen name?", type: "string", options: { list: [{ title: "Real name", value: "real" }, { title: "Pen name", value: "pen" }], layout: "radio" }, initialValue: "real", validation: (Rule) => Rule.required() }),
    defineField({ name: "slug", title: "Web address", type: "slug", options: { source: "displayName", maxLength: 60 }, validation: (Rule) => Rule.required() }),
    defineField({ name: "role", title: "Role", type: "string", description: "For example Editor-in-Chief, or Contributor.", validation: (Rule) => Rule.custom(noContactDetails) }),
    defineField({ name: "tier", title: "Group on the team page", type: "string", options: { list: [{ title: "Founding team (core)", value: "core" }, { title: "Editors and leads", value: "editor" }, { title: "Advisers", value: "adviser" }, { title: "Contributor", value: "contributor" }, { title: "Member", value: "member" }] }, initialValue: "contributor", validation: (Rule) => Rule.required() }),
    defineField({ name: "editorialTeam", title: "Confirmed Publications editorial appointment", type: "boolean", initialValue: false, description: "Enable only for current editorial team members who have agreed to a public listing." }),
    defineField({ name: "section", title: "Section", type: "reference", to: [{ type: "section" }] }),
    defineField({ name: "photo", title: "Photo (optional)", type: "treatedImage" }),
    defineField({
      name: "bio", title: "Bio", type: "text", rows: 4,
      description: "Three sentences at most. Say what you study or write about and any link to the subject you write on.",
      validation: (Rule) => Rule.max(400).custom(noContactDetails).custom((v) => (typeof v === "string" && sentences(v) > 3 ? "Three sentences at most." : true)),
    }),
    defineField({ name: "links", title: "Links", type: "array", of: [defineArrayMember({ type: "object", name: "personLink", fields: [defineField({ name: "label", type: "string", title: "Label", validation: (Rule) => Rule.required() }), defineField({ name: "url", type: "string", title: "Address", validation: (Rule) => Rule.required().custom((v) => (v && safeHref(v) !== "#" && !v.startsWith("mailto:") ? true : "Use an https:// address. No email links on public profiles.")) })], preview: { select: { title: "label", subtitle: "url" } } })] }),
    defineField({
      name: "consent", title: "Consent on file", type: "object",
      description: "A photo, name or bio is shown only if its box is ticked.",
      fields: [
        defineField({ name: "name", title: "Name", type: "boolean", initialValue: false }),
        defineField({ name: "bio", title: "Bio", type: "boolean", initialValue: false }),
        defineField({ name: "photo", title: "Photo", type: "boolean", initialValue: false }),
        defineField({ name: "date", title: "Date given", type: "date" }),
      ],
    }),
    defineField({ name: "active", title: "Show on the team page", type: "boolean", initialValue: true }),
    defineField({ name: "defaultCreditMode", title: "Default credit for new pieces", type: "string", options: { list: ["real", "pen"] }, initialValue: "real", description: "Only a form default. The credit on each piece is chosen on the piece." }),
    defineField({ name: "sortOrder", title: "Order within group", type: "number", initialValue: 100 }),
  ],
  preview: { select: { title: "displayName", subtitle: "tier", media: "photo.image" } },
  orderings: [{ title: "Order", name: "order", by: [{ field: "sortOrder", direction: "asc" }] }],
});
