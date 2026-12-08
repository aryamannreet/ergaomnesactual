import { createClient } from "next-sanity";
import { sanityEnv, sanityConfigured } from "./env";

/**
 * Public read client: no token, CDN on, published documents only.
 * Returns null when no project is configured so the site still renders with built-in defaults.
 * Every public query must use an explicit field list (allow-list), never a spread.
 */
const client = sanityConfigured
  ? createClient({ ...sanityEnv, useCdn: true, perspective: "published" })
  : null;

export async function sanityFetch<T>(query: string, params: Record<string, unknown> = {}, tags: string[] = []): Promise<T | null> {
  if (!client) return null;
  try {
    return await client.fetch<T>(query, params, { next: { revalidate: 3600, tags } });
  } catch {
    // Never leak CMS errors to visitors; defaults render instead.
    return null;
  }
}
