import { cache } from "react";
import { z } from "zod";
import { sanityFetch } from "../sanity/fetch";
import { safeHref } from "../safe/href";
import { TRACKS } from "../forms/schemas";

const link = z.object({ label: z.string().min(1), href: z.string().min(1) });
const linkGroup = z.object({ heading: z.string().min(1), links: z.array(link) });

const wfuSchema = z.object({
  responseTimeDays: z.number().int().min(1).max(30).nullish().transform((v) => v ?? undefined),
  claimDays: z.number().int().min(1).max(90).nullish().transform((v) => v ?? undefined),
  encryptedContactText: z.string().nullish().transform((v) => v?.trim() || undefined),
  tracks: z.array(z.object({ key: z.enum(TRACKS), title: z.string().min(1), text: z.string().nullish(), facts: z.array(z.string()).nullish() })).nullish().transform((v) => v ?? []),
  steps: z.array(z.object({ name: z.string().min(1), text: z.string().nullish(), time: z.string().nullish() })).nullish().transform((v) => v ?? []),
  perks: z.array(z.string().min(1)).nullish().transform((v) => v ?? []),
});
export type WriteForUsSettings = z.infer<typeof wfuSchema>;
const WFU_EMPTY: WriteForUsSettings = { responseTimeDays: undefined, claimDays: undefined, encryptedContactText: undefined, tracks: [], steps: [], perks: [] };

const settingsSchema = z.object({
  writeForUs: wfuSchema.catch(WFU_EMPTY),
  siteName: z.string().min(1).catch("Erga Omnes"),
  tagline: z.string().catch(""),
  defaultTheme: z.enum(["light", "dark"]).catch("light"),
  header: z.array(link).catch([]),
  primary: z.array(link).optional().catch(undefined),
  secondary: z.array(link).catch([]),
  footerGroups: z.array(linkGroup).catch([]),
  footerText: z.string().catch(""),
  footerLinks: z.array(link).catch([]),
  socialLinks: z.array(link).catch([]),
  contactEmail: z.string().catch(""),
});

export type SiteSettings = z.infer<typeof settingsSchema>;
export type NavLink = z.infer<typeof link>;

const LEGACY_TAGLINE = "Law, thought and action, owed to everyone.";
const TAGLINE = "Thought belongs to no one. Towards all.";

export const SETTINGS_DEFAULTS: SiteSettings = {
  siteName: "Erga Omnes",
  tagline: TAGLINE,
  defaultTheme: "light",
  primary: undefined,
  header: [
    { label: "Originals", href: "/originals" },
    { label: "Publications", href: "/publications" },
    { label: "Collections", href: "/collections" },
    { label: "About", href: "/about" },
    { label: "Search", href: "/search" },
  ],
  secondary: [
    { label: "Articles", href: "/publications/articles" },
    { label: "Papers", href: "/publications/papers" },
    { label: "Creative contributions", href: "/publications/creative" },
    { label: "Authors", href: "/publications/authors" },
    { label: "Editorial team", href: "/publications/team" },
    { label: "Contribute", href: "/publications/contribute" },
  ],
  footerGroups: [
    { heading: "Explore", links: [
      { label: "Originals", href: "/originals" }, { label: "Publications", href: "/publications" }, { label: "Collections", href: "/collections" },
    ] },
    { heading: "Participate", links: [
      { label: "Contribute to Publications", href: "/publications/contribute" }, { label: "Editorial team", href: "/publications/team" }, { label: "Newsletter", href: "/newsletter" },
    ] },
    { heading: "Institution", links: [
      { label: "About", href: "/about" }, { label: "Founding manifesto", href: "/institution/manifesto" }, { label: "Institutional register", href: "/institution" },
      { label: "Editorial policies", href: "/institution/publishing" }, { label: "Contributor rights", href: "/institution/copyright" }, { label: "Contact", href: "/contact" },
    ] },
  ],
  footerText: "An independent artistic, intellectual and publishing project.",
  footerLinks: [
    { label: "Open Institution", href: "/institution" },
    { label: "Founding documents", href: "/institution/founding" },
    { label: "Publishing standards", href: "/institution/publishing" },
    { label: "Legal", href: "/institution/legal" },
    { label: "Privacy", href: "/institution/privacy" },
    { label: "Copyright", href: "/institution/copyright" },
    { label: "Contact", href: "/contact" },
  ],
  socialLinks: [],
  contactEmail: "",
  writeForUs: WFU_EMPTY,
};

const QUERY = `*[_id == "settings"][0]{
  siteName, tagline, defaultTheme,
  "header": navigation.header[]{label, href},
  "primary": navigation.primary[]{label, href},
  "secondary": navigation.secondary[]{label, href},
  "footerGroups": navigation.footerGroups[]{heading, links[]{label, href}},
  "footerText": footer.text,
  "footerLinks": navigation.footer[]{label, href},
  "socialLinks": socialLinks[]{label, "href": url},
  contactEmail,
  "writeForUs": writeForUs{ responseTimeDays, claimDays, encryptedContactText, tracks[]{ key, title, text, facts }, steps[]{ name, text, time }, perks }
}`;

const legacyLinks: Record<string, NavLink> = {
  "/writing": { label: "Publications", href: "/publications" },
  "/team": { label: "Editorial team", href: "/publications/team" },
  "/write-for-us": { label: "Contribute to Publications", href: "/publications/contribute" },
  "/gallery": { label: "Gallery archive", href: "/publications/creative/gallery" },
  "/magazine": { label: "Collections", href: "/collections" },
};
const clean = (links: NavLink[]) => links.map((l) => legacyLinks[l.href] ?? { label: l.label, href: safeHref(l.href) }).filter((l) => l.href !== "#");

export function normalizeSettings(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== "object") return SETTINGS_DEFAULTS;
  const s = settingsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v ?? undefined])));
  const legacyHeader = new Set([...Object.keys(legacyLinks), ...SETTINGS_DEFAULTS.header.map(({ href }) => href)]);
  const primary = s.primary ? clean(s.primary) : [...SETTINGS_DEFAULTS.header, ...clean(s.header.filter(({ href }) => !legacyHeader.has(href)))];
  return {
    ...s,
    tagline: !s.tagline || s.tagline === LEGACY_TAGLINE ? TAGLINE : s.tagline,
    header: primary.some(({ href }) => href === "/search") ? primary : [...primary, { label: "Search", href: "/search" }],
    secondary: s.secondary.length ? clean(s.secondary) : SETTINGS_DEFAULTS.secondary,
    footerGroups: s.footerGroups.length ? s.footerGroups.map(({ heading, links }) => ({ heading, links: clean(links) })) : SETTINGS_DEFAULTS.footerGroups,
    footerText: s.footerText || SETTINGS_DEFAULTS.footerText,
    footerLinks: clean(s.footerLinks),
    socialLinks: clean(s.socialLinks),
  };
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const raw = await sanityFetch<unknown>(QUERY, {}, ["settings"]);
  return normalizeSettings(raw);
});
