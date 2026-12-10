import { sanityConfigured } from "../sanity/env";
import { sanityFetch } from "../sanity/fetch";
import { QUERIES, type QueryName } from "./queries";
import { sampleQuery } from "./sample";
import { FOUNDER_AUTHOR_ID } from "./branch";

/**
 * Sample content is allowed ONLY outside production and only when no CMS is configured,
 * so a misconfigured production site shows empty states, never fake articles.
 */
export const sampleMode = !sanityConfigured && process.env.NODE_ENV !== "production";

/** Run a named query against the CMS (or the sample source in dev). Returns null when unavailable. */
export async function runQuery(name: QueryName, params: Record<string, unknown> = {}): Promise<unknown> {
  if (sanityConfigured) {
    const { groq, tags } = QUERIES[name];
    return sanityFetch<unknown>(QUERIES[name].groq, groq.includes("$founder") ? { ...params, founder: FOUNDER_AUTHOR_ID } : params, [...tags]);
  }
  if (sampleMode) return sampleQuery(name, params);
  return null;
}
