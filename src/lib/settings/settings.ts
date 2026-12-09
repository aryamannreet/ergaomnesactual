import { cache } from "react";
import { z } from "zod";
import { sanityFetch } from "../sanity/fetch";
import { safeHref } from "../safe/href";

const link = z.object({ label: z.string().min(1), href: z.string().min(1) });

const wfuSchema = z.object({
  responseTimeDays: z.number().int().min(1).max(30).nullish().transform((v) => v ?? undefined),
  claimDays: z.number().int().min(1).max(90).nullish().transform((v) => v ?? undefined),
  encryptedContactText: z.string().nullish().transform((v) => v?.trim() || undefined),
  tracks: z.array(z.object({ key: z.enum(["first-piece", "regular", "paper"]), title: z.string().min(1), text: z.string().nullish(), facts: z.array(z.string()).nullish() })).nullish().transform((v) => v ?? []),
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
  footerText: z.string().catch(""),
  footerLinks: z.array(link).catch([]),
  socialLinks: z.array(link).catch([]),
  contactEmail: z.string().catch(""),
});

export type SiteSettings = z.infer<typeof settingsSchema>;
export type NavLink = z.infer<typeof link>;

/** Placeholder navigation shown only until editors fill Settings (the design preview's menu). */
export const SETTINGS_DEFAULTS: SiteSettings = {
  siteName: "Erga Omnes",
  tagline: "Law, thought and action, owed to everyone.",
  defaultTheme: "light",
  header: [
    { label: "Writing", href: "/writing" },
    { label: "Team", href: "/team" },
    { label: "Gallery", href: "/gallery" },
    { label: "Write for us", href: "/write-for-us" },
    { label: "About", href: "/about" },
  ],
  footerText: "",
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
  "footerText": footer.text,
  "footerLinks": navigation.footer[]{label, href},
  "socialLinks": socialLinks[]{label, "href": url},
  contactEmail,
  "writeForUs": writeForUs{ responseTimeDays, claimDays, encryptedContactText, tracks[]{ key, title, text, facts }, steps[]{ name, text, time }, perks }
}`;

const clean = (links: NavLink[]) => links.map((l) => ({ label: l.label, href: safeHref(l.href) }));

export function normalizeSettings(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== "object") return SETTINGS_DEFAULTS;
  const s = settingsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v ?? undefined])));
  return {
    ...s,
    header: s.header.length ? clean(s.header) : SETTINGS_DEFAULTS.header,
    footerLinks: clean(s.footerLinks),
    socialLinks: clean(s.socialLinks),
  };
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const raw = await sanityFetch<unknown>(QUERY, {}, ["settings"]);
  return normalizeSettings(raw);
});
