import { SITE_URL } from "./site-url";

export type FooterLink = { label: string; href: string };
export type FooterGroup = { heading: string; links: FooterLink[] };

/** Hosts that are this same site (the live address and the old preview address). Their absolute links become relative. */
const OWN_HOSTS = new Set([new URL(SITE_URL).host, "ergaomnesactual.vercel.app"]);

/** Pages that belong in the Legal group, in display order. */
const LEGAL_PATHS = ["/institution/privacy", "/institution/complaints", "/institution/publishing", "/institution/copyright"];

export function localizeHref(href: string): string {
  try {
    const url = new URL(href);
    if (OWN_HOSTS.has(url.host)) return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    /* already relative */
  }
  return href;
}

const pathOf = (href: string) => href.split(/[?#]/)[0].replace(/\/+$/, "") || "/";

/** Drops a trailing copy of the tagline (or its last sentence) and makes sure the paragraph ends with punctuation. */
export function footerDescription(text: string, tagline: string): string {
  let out = text.trim();
  const lastSentence = tagline.trim().replace(/[.!?]+$/, "").split(/(?<=[.!?])\s+/).pop() ?? "";
  for (const candidate of [tagline.trim(), lastSentence].filter(Boolean)) {
    const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[.!?]+$/, "");
    out = out.replace(new RegExp(`\\s*${escaped}[.!?]*\\s*$`, "i"), "").trim();
  }
  return out && !/[.!?]$/.test(out) ? `${out}.` : out;
}

/** Merges grouped and loose links, removes duplicates (same page or same label), and gathers the legal pages into one group. */
export function buildFooterGroups(groups: FooterGroup[], loose: FooterLink[], legalHeading: string): FooterGroup[] {
  const seenPath = new Set<string>();
  const seenLabel = new Set<string>();
  const legal = new Map<string, FooterLink>();
  const take = (link: FooterLink): FooterLink | null => {
    const href = localizeHref(link.href);
    const path = pathOf(href);
    const label = link.label.trim().toLowerCase();
    if (seenPath.has(path) || seenLabel.has(label)) return null;
    seenPath.add(path);
    seenLabel.add(label);
    return { label: link.label, href };
  };

  const sorted = groups.map(({ heading, links }) => ({ heading, links: [] as FooterLink[], source: links }));
  for (const group of sorted) {
    for (const link of group.source) {
      const kept = take(link);
      if (!kept) continue;
      if (LEGAL_PATHS.includes(pathOf(kept.href))) legal.set(pathOf(kept.href), kept);
      else group.links.push(kept);
    }
  }
  const extras: FooterLink[] = [];
  for (const link of loose) {
    const kept = take(link);
    if (!kept) continue;
    if (LEGAL_PATHS.includes(pathOf(kept.href))) legal.set(pathOf(kept.href), kept);
    else extras.push(kept);
  }
  const result: FooterGroup[] = sorted.map(({ heading, links }) => ({ heading, links })).filter((g) => g.links.length > 0);
  if (extras.length) {
    const target = result[result.length - 1];
    if (target) target.links.push(...extras);
    else result.push({ heading: legalHeading, links: extras });
  }
  const legalLinks = LEGAL_PATHS.map((p) => legal.get(p)).filter((l): l is FooterLink => Boolean(l));
  if (legalLinks.length) result.push({ heading: legalHeading, links: legalLinks });
  return result;
}
