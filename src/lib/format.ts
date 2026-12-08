import type { Credit } from "./seo/credit";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const longFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const parse = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "08 Dec 2026"; empty string when the date is missing or invalid. */
export const formatDate = (iso?: string | null) => { const d = parse(iso); return d ? dateFmt.format(d) : ""; };
export const formatDateLong = (iso?: string | null) => { const d = parse(iso); return d ? longFmt.format(d) : ""; };
export const isoDate = (iso?: string | null) => parse(iso)?.toISOString() ?? undefined;

/** Names for a byline line. Anonymous credits use the Site text label passed in. */
export function creditLine(credits: Credit[], anonymousLabel: string): string {
  return credits.map((c) => (c.kind === "person" ? c.person.displayName : anonymousLabel)).join(", ");
}

export const joinMeta = (parts: (string | undefined | false | null)[]) => parts.filter(Boolean).join(" / ");
