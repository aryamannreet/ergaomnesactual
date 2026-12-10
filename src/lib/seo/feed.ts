/**
 * RSS 2.0 for ARTICLES ONLY. Pure functions, no I/O.
 * The feed is built from the same public repo functions as the pages, so it carries exactly what a reader can see:
 * title, link, date, section, lede and display-name credits. Anonymous pieces use the anonymous label; no
 * email addresses, no real names that are not already public profiles, no body text.
 */
export type FeedItem = { title: string; url: string; date: string; summary?: string; section?: string; branch?: string; creators: string[] };
export type FeedInput = { title: string; description: string; siteUrl: string; feedUrl: string; items: FeedItem[]; language?: string };

/** XML 1.0 forbids most control characters and the two non-characters U+FFFE and U+FFFF. */
const forbidden = (c: number) => (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) || c === 0xfffe || c === 0xffff;

/** Escape for XML text and attribute values, and drop characters XML 1.0 forbids. */
export function xmlEscape(s: string): string {
  return Array.from(s)
    .filter((ch) => !forbidden(ch.charCodeAt(0)))
    .join("")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const rfc822 = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? null : d.toUTCString(); };

export function buildRss({ title, description, siteUrl, feedUrl, items, language = "en" }: FeedInput): string {
  const valid = items.filter((i) => rfc822(i.date));
  const newest = valid.map((i) => new Date(i.date).getTime()).sort((a, b) => b - a)[0];
  const body = valid.map((i) => [
    "    <item>",
    `      <title>${xmlEscape(i.title)}</title>`,
    `      <link>${xmlEscape(i.url)}</link>`,
    `      <guid isPermaLink="true">${xmlEscape(i.url)}</guid>`,
    `      <pubDate>${rfc822(i.date)}</pubDate>`,
    ...(i.section ? [`      <category>${xmlEscape(i.section)}</category>`] : []),
    ...(i.branch ? [`      <category>${xmlEscape(i.branch)}</category>`] : []),
    ...(i.creators.length ? [`      <dc:creator>${xmlEscape(i.creators.join(", "))}</dc:creator>`] : []),
    ...(i.summary ? [`      <description>${xmlEscape(i.summary)}</description>`] : []),
    "    </item>",
  ].join("\n")).join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${xmlEscape(title)}</title>`,
    `    <link>${xmlEscape(siteUrl)}</link>`,
    `    <description>${xmlEscape(description)}</description>`,
    `    <language>${xmlEscape(language)}</language>`,
    `    <atom:link href="${xmlEscape(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...(newest ? [`    <lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>`] : []),
    body,
    "  </channel>",
    "</rss>",
    "",
  ].filter((l) => l !== "").join("\n");
}
