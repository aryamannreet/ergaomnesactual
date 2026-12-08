import { sanityConfigured } from "../sanity/env";
import { sanityFetch } from "../sanity/fetch";
import { QUERIES, type QueryName } from "./queries";
import { sampleQuery } from "./sample";

/**
 * Sample content is allowed ONLY outside production and only when no CMS is configured,
 * so a misconfigured production site shows empty states, never fake articles.
 */
export const sampleMode = !sanityConfigured && process.env.NODE_ENV !== "production";

/** Run a named query against the CMS (or the sample source in dev). Returns null when unavailable. */
export async function runQuery(name: QueryName, params: Record<string, unknown> = {}): Promise<unknown> {
  if (sanityConfigured) return sanityFetch<unknown>(QUERIES[name].groq, params, [...QUERIES[name].tags]);
  if (sampleMode) return sampleQuery(name, params);
  return null;
}
