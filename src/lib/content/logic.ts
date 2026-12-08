import type { CitationDTO, GlossaryTerm, Label, PortableBody, PtBlock } from "./types";
import type { Credit } from "../seo/credit";

/** Words per minute for reading time; computed, never typed. */
export const WPM = 220;
export const readingMinutes = (chars: number) => Math.max(1, Math.round(chars / 5 / WPM));
export const wordsFromChars = (chars: number) => Math.round(chars / 5);

export function blockText(b: PtBlock): string {
  return b.children.map((c) => c.text).join("");
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "section";
}

export type Heading = { id: string; text: string; level: 2 | 3 };

/** Anchors for h2/h3 headings, de-duplicated. Used by the rail contents list and the body renderer. */
export function headingsOf(body: PortableBody): Heading[] {
  const seen = new Map<string, number>();
  const out: Heading[] = [];
  for (const n of body) {
    if (n._type !== "block" || (n.style !== "h2" && n.style !== "h3")) continue;
    const text = blockText(n);
    const base = slugify(text);
    const c = (seen.get(base) ?? 0) + 1;
    seen.set(base, c);
    out.push({ id: c === 1 ? base : `${base}-${c}`, text, level: n.style === "h2" ? 2 : 3 });
  }
  return out;
}

/** Inline references in order of first appearance across the body. */
export function referencesInOrder(body: PortableBody) {
  const terms: string[] = [];
  const cites: string[] = [];
  for (const n of body) {
    if (n._type !== "block") continue;
    for (const d of n.markDefs) {
      if (!d.ref) continue;
      if (d._type === "glossedTerm" && !terms.includes(d.ref)) terms.push(d.ref);
      if (d._type === "citationRef" && !cites.includes(d.ref)) cites.push(d.ref);
    }
  }
  return { terms, cites };
}

export type Analysis = {
  /** citation id -> number (1-based). Cited in text first, then the rest of the record. */
  citationNumber: Map<string, number>;
  orderedCitations: CitationDTO[];
  /** term id -> letter (a, b, c ...). */
  termLetter: Map<string, string>;
  terms: Map<string, GlossaryTerm>;
};

const letter = (i: number) => {
  let n = i, s = "";
  do { s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
  return s;
};

/** Numbers and letters are computed from the text, so they can never drift from it. */
export function analyse(body: PortableBody, citations: CitationDTO[], termList: GlossaryTerm[], extraCitationIds: string[] = []): Analysis {
  const { terms: termIds, cites } = referencesInOrder(body);
  const byId = new Map(citations.map((c) => [c._id, c]));
  const orderIds = [...cites, ...extraCitationIds.filter((id) => !cites.includes(id))].filter((id) => byId.has(id));
  const citationNumber = new Map(orderIds.map((id, i) => [id, i + 1]));
  const tById = new Map(termList.map((t) => [t._id, t]));
  const known = termIds.filter((id) => tById.has(id));
  return {
    citationNumber,
    orderedCitations: orderIds.map((id) => byId.get(id)!),
    termLetter: new Map(known.map((id, i) => [id, letter(i)])),
    terms: tById,
  };
}

/** Distinct glossary term ids used in a piece, for the Record stamp's term count. */
export const termCount = (body: PortableBody) => referencesInOrder(body).terms.length;

/* ---------- Writing index filtering ---------- */
export type WritingQuery = { tab: "articles" | "papers"; section: string[]; q: string };

export function parseWritingQuery(params: URLSearchParams | Record<string, string | string[] | undefined>): WritingQuery {
  const get = (k: string): string[] => {
    const v = params instanceof URLSearchParams ? params.getAll(k) : params[k];
    return (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
  };
  const tab = get("tab")[0] === "papers" ? "papers" : "articles";
  return { tab, section: get("section"), q: (get("q")[0] ?? "").slice(0, 100) };
}

export function writingQueryString(q: WritingQuery): string {
  const p = new URLSearchParams();
  if (q.tab === "papers") p.set("tab", "papers");
  if (q.section.length) p.set("section", q.section.join(","));
  if (q.q.trim()) p.set("q", q.q.trim());
  const s = p.toString();
  return s ? `?${s}` : "";
}

export type Searchable = { title: string; lede?: string; sectionSlug?: string; extra: string[] };

export function matchesWriting(item: Searchable, q: WritingQuery): boolean {
  if (q.section.length && !(item.sectionSlug && q.section.includes(item.sectionSlug))) return false;
  const needle = q.q.trim().toLowerCase();
  if (!needle) return true;
  const hay = [item.title, item.lede ?? "", ...item.extra].join(" \n ").toLowerCase();
  return needle.split(/\s+/).every((w) => hay.includes(w));
}

/* ---------- Contributors (computed from published work) ---------- */
export type PieceRef = { slug: string; title: string; href: string; date: string; credits: Credit[] };
export type ContributorRow = { slug: string; name: string; section?: string; count: number; latestTitle: string; latestHref: string; latestDate: string };

/** Everyone with a published piece, by pen or real profile. Anonymous bylines are never listed. */
export function contributorsFrom(pieces: PieceRef[]): ContributorRow[] {
  const map = new Map<string, ContributorRow>();
  for (const p of pieces) {
    for (const c of p.credits) {
      if (c.kind !== "person" || !c.person.slug) continue;
      const cur = map.get(c.person.slug);
      if (!cur) {
        map.set(c.person.slug, { slug: c.person.slug, name: c.person.displayName, section: c.person.section, count: 1, latestTitle: p.title, latestHref: p.href, latestDate: p.date });
      } else {
        cur.count += 1;
        if (p.date > cur.latestDate) Object.assign(cur, { latestTitle: p.title, latestHref: p.href, latestDate: p.date });
      }
    }
  }
  return [...map.values()].sort((a, b) => (a.latestDate < b.latestDate ? 1 : a.latestDate > b.latestDate ? -1 : a.name.localeCompare(b.name)));
}

/* ---------- Related pieces ---------- */
export function relatedFor<T extends { id: string; section: { slug: string } | null; publishedAt: string; label: Label }>(
  current: T, all: T[], manualIds: string[], limit = 3,
): T[] {
  const byId = new Map(all.map((a) => [a.id, a]));
  const manual = manualIds.map((id) => byId.get(id)).filter((a): a is T => !!a && a.id !== current.id);
  if (manual.length >= limit) return manual.slice(0, limit);
  const rest = all
    .filter((a) => a.id !== current.id && !manual.some((m) => m.id === a.id))
    .sort((a, b) => {
      const sa = a.section?.slug === current.section?.slug ? 1 : 0;
      const sb = b.section?.slug === current.section?.slug ? 1 : 0;
      return sb - sa || (a.publishedAt < b.publishedAt ? 1 : -1);
    });
  return [...manual, ...rest].slice(0, limit);
}
