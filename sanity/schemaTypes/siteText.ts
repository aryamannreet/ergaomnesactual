import { defineField, defineType } from "sanity";
import { SITE_TEXT_KEYS } from "../../src/lib/text/defaults";

export const siteText = defineType({
  name: "siteText",
  title: "Site text",
  type: "document",
  fields: [
    defineField({
      name: "key",
      title: "Where this text appears",
      type: "string",
      description: "Pick the label, button or message to change. Keys come from the code; to add a new one ask a developer.",
      options: { list: SITE_TEXT_KEYS.map((k) => ({ title: k, value: k })) },
      validation: (Rule) =>
        Rule.required().custom(async (key, ctx) => {
          if (!key) return true;
          const id = (ctx.document?._id ?? "").replace(/^drafts\./, "");
          const client = ctx.getClient({ apiVersion: "2026-01-01" });
          const clash = await client.fetch<number>(
            `count(*[_type == "siteText" && key == $key && !(_id in [$id, "drafts." + $id])])`,
            { key, id },
          );
          return clash > 0 ? "A record for this text already exists. Edit that one instead." : true;
        }),
    }),
    defineField({
      name: "value",
      title: "Text",
      type: "text",
      rows: 2,
      description: "Plain text only. Placeholders such as {year} and {siteName} are filled in automatically where the default uses them.",
      validation: (Rule) =>
        Rule.required()
          .max(600)
          .custom((v) => (typeof v === "string" && /[<>]/.test(v) ? "No HTML or angle brackets, plain text only." : true)),
    }),
  ],
  preview: {
    select: { title: "key", subtitle: "value" },
  },
  orderings: [{ title: "Key", name: "keyAsc", by: [{ field: "key", direction: "asc" }] }],
});
