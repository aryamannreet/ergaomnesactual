import { cache } from "react";
import { z } from "zod";
import { SITE_TEXT_DEFAULTS, type SiteTextKey } from "./defaults";
import { sanityFetch } from "../sanity/fetch";

const recordSchema = z.array(z.object({ key: z.string(), value: z.string() }));

export type TextFn = (key: SiteTextKey, vars?: Record<string, string | number>) => string;

/** Pure: merge CMS records over defaults. Unknown keys and empty values are ignored. */
export function mergeSiteText(records: unknown): Record<SiteTextKey, string> {
  const merged: Record<string, string> = { ...SITE_TEXT_DEFAULTS };
  const parsed = recordSchema.safeParse(records);
  if (parsed.success) {
    for (const r of parsed.data) {
      const value = r.value.replace(/\s*\[(?:needs\s+)?legal\s+review\]/gi, "").trim();
      if (r.key in SITE_TEXT_DEFAULTS && value !== "") merged[r.key] = value;
    }
  }
  return merged as Record<SiteTextKey, string>;
}

/** Pure: build the lookup function with {placeholder} substitution. */
export function makeText(dict: Record<SiteTextKey, string>): TextFn {
  return (key, vars) => {
    const raw = dict[key] ?? SITE_TEXT_DEFAULTS[key];
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
  };
}

export const getText = cache(async (): Promise<TextFn> => {
  const records = await sanityFetch<unknown>(`*[_type == "siteText"]{key, value}`, {}, ["siteText"]);
  return makeText(mergeSiteText(records));
});
