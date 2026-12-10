/**
 * Slugs a custom Page may never use, because the site or Studio already owns them.
 * Shared by the Studio validation, the [slug] route and the tests. Pure, no imports.
 */
export const RESERVED_SLUGS = [
  "studio", "api", "preview", "admin", "login", "logout", "identity",
  "writing", "papers", "paper", "articles", "article", "archive", "section", "sections",
  "team", "author", "authors", "gallery", "write-for-us", "pitch", "pitches", "wanted",
  "originals", "publications", "collections", "works", "magazine", "institution",
  "about", "contact", "newsletter", "search", "glossary", "standards", "events", "event",
  "feed", "feed.xml", "rss", "atom", "sitemap", "sitemap.xml", "robots", "robots.txt",
  "og", "kitchen-sink", "not-found", "404", "500", "_next", "static", "public", "favicon.ico",
] as const;

const RESERVED = new Set<string>(RESERVED_SLUGS);

export const isReservedSlug = (slug: string) => RESERVED.has(slug.trim().toLowerCase());

/** Returns true when valid, otherwise a plain-language message for the editor. */
export function validatePageSlug(slug: string | undefined | null): true | string {
  if (!slug) return "A web address is required.";
  if (slug.length > 60) return "Keep the web address under 60 characters.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use only lowercase letters, numbers and single hyphens, for example privacy-policy.";
  }
  if (isReservedSlug(slug)) return `"${slug}" is used by the site itself. Choose a different web address.`;
  return true;
}
