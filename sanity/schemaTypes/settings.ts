import { defineArrayMember, defineField, defineType } from "sanity";
import { WORK_REFERENCES } from "../../src/lib/content/formats";
import { HOME_V2_SECTIONS } from "../../src/lib/content/home-sections";
import { safeHref } from "../../src/lib/safe/href";

const linkValidation = (Rule: import("sanity").StringRule) =>
  Rule.required().custom((v) =>
    v && safeHref(v) !== "#" ? true : "Use a page on this site (starts with /), an https:// address or a mailto: link.",
  );

const navLink = defineType({
  name: "navLink",
  title: "Link",
  type: "object",
  fields: [
    defineField({ name: "label", title: "Label", type: "string", validation: (Rule) => Rule.required().max(40) }),
    defineField({ name: "href", title: "Goes to", type: "string", validation: linkValidation }),
  ],
  preview: { select: { title: "label", subtitle: "href" } },
});

const socialLink = defineType({
  name: "socialLink",
  title: "Social link",
  type: "object",
  fields: [
    defineField({ name: "label", title: "Name", type: "string", validation: (Rule) => Rule.required().max(40) }),
    defineField({ name: "url", title: "Address", type: "string", validation: linkValidation }),
  ],
  preview: { select: { title: "label", subtitle: "url" } },
});

export const settings = defineType({
  name: "settings",
  title: "Settings",
  type: "document",
  groups: [
    { name: "general", title: "General", default: true },
    { name: "navigation", title: "Menus and footer" },
    { name: "homepage", title: "Home page" },
    { name: "seo", title: "Search and sharing" },
  ],
  fields: [
    defineField({ name: "siteName", title: "Site name", type: "string", group: "general", initialValue: "Erga Omnes", validation: (Rule) => Rule.required() }),
    defineField({ name: "tagline", title: "Tagline", type: "string", group: "general", initialValue: "Thought belongs to no one. Towards all." }),
    defineField({
      name: "defaultTheme",
      title: "Default theme",
      type: "string",
      group: "general",
      description: "What first-time visitors see. Visitors can switch; colors themselves are fixed in code.",
      options: { list: [{ title: "Concrete (light)", value: "light" }, { title: "Night (dark)", value: "dark" }], layout: "radio" },
      initialValue: "light",
    }),
    defineField({
      name: "contactEmail",
      title: "Public contact mailbox",
      type: "string",
      group: "general",
      description: "A shared mailbox only. Never a personal address.",
      validation: (Rule) => Rule.regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { name: "email" }).warning("This does not look like an email address."),
    }),
    defineField({ name: "socialLinks", title: "Social links", type: "array", group: "general", of: [defineArrayMember({ type: "socialLink" })] }),
    defineField({
      name: "navigation",
      title: "Menus",
      type: "object",
      group: "navigation",
      fields: [
        defineField({ name: "primary", title: "Primary navigation", type: "array", of: [defineArrayMember({ type: "navLink" })], validation: (Rule) => Rule.max(8) }),
        defineField({ name: "secondary", title: "Publications navigation", type: "array", of: [defineArrayMember({ type: "navLink" })] }),
        defineField({ name: "footerGroups", title: "Footer link groups", type: "array", of: [defineArrayMember({
          type: "object", fields: [
            defineField({ name: "heading", type: "string", validation: (Rule) => Rule.required() }),
            defineField({ name: "links", type: "array", of: [defineArrayMember({ type: "navLink" })] }),
          ],
        })] }),
        defineField({ name: "header", title: "Header menu", type: "array", of: [defineArrayMember({ type: "navLink" })], validation: (Rule) => Rule.max(8) }),
        defineField({ name: "footer", title: "Footer links", type: "array", of: [defineArrayMember({ type: "navLink" })] }),
      ],
    }),
    defineField({
      name: "footer",
      title: "Footer",
      type: "object",
      group: "navigation",
      fields: [defineField({ name: "text", title: "Footer line", type: "text", rows: 2 })],
    }),
    defineField({
      name: "homepage",
      title: "Home page",
      type: "object",
      group: "homepage",
      description: "Choose what the home page shows. Anything left empty is picked automatically from the newest published pieces.",
      fields: [
        defineField({ name: "feature", title: "Featured work or Collection", type: "reference", to: [...WORK_REFERENCES, { type: "collection" }] }),
        defineField({ name: "originals", title: "Featured Originals", type: "array", of: [defineArrayMember({ type: "reference", to: WORK_REFERENCES })], validation: (Rule) => Rule.max(6).unique() }),
        defineField({ name: "publications", title: "Featured Publications", type: "array", of: [defineArrayMember({ type: "reference", to: WORK_REFERENCES })], validation: (Rule) => Rule.max(6).unique() }),
        defineField({ name: "collections", title: "Featured Collections", type: "array", of: [defineArrayMember({ type: "reference", to: [{ type: "collection" }] })], validation: (Rule) => Rule.max(6).unique() }),
        defineField({
          name: "v2Sections", title: "Homepage sections in display order", type: "array",
          of: [defineArrayMember({ type: "string" })],
          options: { list: Object.entries(HOME_V2_SECTIONS).map(([value, title]) => ({ title, value })) },
          validation: (Rule) => Rule.unique(),
          description: "Remove a section to hide it. Manage the section text under Site text.",
        }),
        defineField({ name: "leadStory", title: "Lead story", type: "reference", to: [{ type: "article" }], description: "Leave empty to use the newest featured piece." }),
        defineField({ name: "featuredArticles", title: "Cards under the lead (up to 6)", type: "array", of: [defineArrayMember({ type: "reference", to: [{ type: "article" }] })], validation: (Rule) => Rule.max(6) }),
        defineField({
          name: "sections", title: "Order of sections", type: "array", of: [defineArrayMember({ type: "string" })],
          options: { list: [{ title: "Lead story", value: "lead" }, { title: "About the house", value: "about" }, { title: "Latest pieces", value: "latest" }, { title: "Papers", value: "papers" }, { title: "Newsletter block", value: "newsletter" }] },
          description: "Add, remove and drag to reorder. Empty means: lead story, about the house, latest pieces, papers, newsletter.",
        }),
      ],
    }),
    defineField({
      name: "writeForUs",
      title: "Contribution portal",
      type: "object",
      group: "general",
      description: "Leave a list empty to use the built-in wording (editable under Site text, keys starting wfu.). Only promise response times the team can keep.",
      fields: [
        defineField({ name: "responseTimeDays", title: "We reply within (days)", type: "number", validation: (Rule) => Rule.integer().min(1).max(30) }),
        defineField({ name: "claimDays", title: "A claimed topic is held for (days)", type: "number", validation: (Rule) => Rule.integer().min(1).max(90) }),
        defineField({
          name: "encryptedContactText", title: "Secure contact text", type: "text", rows: 3,
          description: "Shown to writers who prefer a secure channel, for example an encrypted messenger address. Leave empty to show nothing. Only the Admin should edit this.",
        }),
        defineField({
          name: "tracks", title: "Tracks", type: "array",
          of: [defineArrayMember({
            type: "object",
            fields: [
              defineField({ name: "key", title: "Track", type: "string", options: { list: [{ title: "Your first piece", value: "first-piece" }, { title: "Regular contributor", value: "regular" }, { title: "Paper author", value: "paper" }, { title: "Creative contribution", value: "creative" }], layout: "radio" }, validation: (Rule) => Rule.required() }),
              defineField({ name: "title", title: "Title", type: "string", validation: (Rule) => Rule.required() }),
              defineField({ name: "text", title: "Description", type: "text", rows: 2 }),
              defineField({ name: "facts", title: "Three short facts", type: "array", of: [defineArrayMember({ type: "string" })], validation: (Rule) => Rule.max(3) }),
            ],
            preview: { select: { title: "title", subtitle: "key" } },
          })],
          validation: (Rule) => Rule.max(4),
        }),
        defineField({
          name: "steps", title: "How it works (five steps)", type: "array",
          of: [defineArrayMember({
            type: "object",
            fields: [
              defineField({ name: "name", title: "Name", type: "string", validation: (Rule) => Rule.required() }),
              defineField({ name: "text", title: "One sentence", type: "string" }),
              defineField({ name: "time", title: "Time commitment", type: "string" }),
            ],
            preview: { select: { title: "name", subtitle: "time" } },
          })],
          validation: (Rule) => Rule.max(5),
        }),
        defineField({ name: "perks", title: "What you get", type: "array", of: [defineArrayMember({ type: "string" })], description: "Only list what the team will deliver." }),
      ],
    }),
    defineField({
      name: "seoDefaults",
      title: "Search and sharing defaults",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", title: "Default title", type: "string", validation: (Rule) => Rule.max(70) }),
        defineField({ name: "description", title: "Default description", type: "text", rows: 3, validation: (Rule) => Rule.max(160) }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Settings" }) },
});

export const settingsObjects = [navLink, socialLink];
