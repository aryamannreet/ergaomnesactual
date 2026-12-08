import { cache } from "react";
import { z } from "zod";
import { sanityFetch } from "./sanity/fetch";
import { safeHref } from "./safe/href";

const itemSchema = z.object({ text: z.string().min(1), link: z.string().nullish() });
export type TickerEntry = { text: string; href: string | null };

/** Shown only when no ticker records exist yet (real ticker content is real citations, see Masthead README). */
export const TICKER_PLACEHOLDER: TickerEntry[] = [
  { text: "UN Charter art. 51", href: null },
  { text: "Rome Statute art. 8", href: null },
  { text: "Vienna Convention on the Law of Treaties", href: null },
];

export function normalizeTicker(raw: unknown): TickerEntry[] {
  const parsed = z.array(itemSchema).safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.map((i) => ({ text: i.text, href: i.link ? safeHref(i.link) : null }));
}

export const getTicker = cache(async (): Promise<TickerEntry[]> => {
  const raw = await sanityFetch<unknown>(
    `*[_type == "tickerItem" && (!defined(expiresAt) || expiresAt > now())] | order(order asc){text, link}`,
    {},
    ["tickerItem"],
  );
  return raw === null ? TICKER_PLACEHOLDER : normalizeTicker(raw);
});
