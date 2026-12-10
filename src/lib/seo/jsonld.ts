import type { ArticleView, PaperView } from "../content/repo";
import { isoDate } from "../format";
import { absoluteUrl } from "../site-url";
import type { Credit } from "./credit";
import { BRANCH_LABEL } from "../content/branch";

/**
 * Structured data (schema.org JSON-LD). Pure functions, no I/O.
 *
 * Credit rules (design/authors.md): anonymous pieces name the publisher, never a person, and carry no author link.
 * Pen and real credits name the public profile only, which already passed the consent check in credit.ts.
 * Nothing here can read the identity vault: it receives already-resolved display data only.
 */
export type JsonLd = Record<string, unknown>;

export function publisherOrg(siteName: string): JsonLd {
  return { "@type": "Organization", name: siteName, url: absoluteUrl("/") };
}

/** One entry per credit. Anonymous credits collapse into the publisher (no person, no URL). */
export function authorsFor(credits: Credit[], siteName: string): JsonLd[] {
  const out: JsonLd[] = [];
  let anonymousAdded = false;
  for (const c of credits) {
    if (c.kind === "anonymous") {
      if (!anonymousAdded) out.push(publisherOrg(siteName));
      anonymousAdded = true;
      continue;
    }
    out.push({ "@type": "Person", name: c.person.displayName, ...(c.person.slug ? { url: absoluteUrl(`/author/${c.person.slug}`) } : {}) });
  }
  return out.length ? out : [publisherOrg(siteName)];
}

const oneOrMany = <T,>(v: T[]) => (v.length === 1 ? v[0] : v);

export function articleJsonLd(a: ArticleView, siteName: string): JsonLd {
  const url = absoluteUrl(a.href);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    ...(a.lede ? { description: a.lede } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    image: [absoluteUrl(`${a.href}/og`)],
    datePublished: isoDate(a.publishedAt),
    dateModified: isoDate(a.updatedAt ?? a.publishedAt),
    ...(a.section ? { articleSection: a.section.name } : {}),
    ...(a.branch && { isPartOf: { "@type": "WebSite", name: BRANCH_LABEL[a.branch], url: absoluteUrl(`/${a.branch}`) } }),
    author: oneOrMany(authorsFor(a.credits, siteName)),
    publisher: publisherOrg(siteName),
    inLanguage: "en",
  };
}

export function paperJsonLd(p: PaperView, siteName: string): JsonLd {
  const url = absoluteUrl(p.href);
  return {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: p.title,
    abstract: p.abstract,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    image: [absoluteUrl(`${p.href}/og`)],
    ...(p.keywords.length ? { keywords: p.keywords.join(", ") } : {}),
    ...(p.publishedAt ? { datePublished: isoDate(p.publishedAt), dateModified: isoDate(p.publishedAt) } : {}),
    ...(p.section ? { articleSection: p.section.name } : {}),
    ...(p.branch && { isPartOf: { "@type": "WebSite", name: BRANCH_LABEL[p.branch], url: absoluteUrl(`/${p.branch}`) } }),
    ...(p.doi ? { identifier: { "@type": "PropertyValue", propertyID: "DOI", value: p.doi } } : {}),
    ...(p.licence ? { license: p.licence } : {}),
    author: oneOrMany(authorsFor(p.credits, siteName)),
    publisher: publisherOrg(siteName),
    inLanguage: "en",
  };
}

/** Home page structured data for the organisation and the site. */
export function siteJsonLd(siteName: string, tagline: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { ...publisherOrg(siteName), ...(tagline ? { description: tagline } : {}) },
      { "@type": "WebSite", name: siteName, url: absoluteUrl("/"), inLanguage: "en", ...(tagline ? { description: tagline } : {}) },
    ],
  };
}

/**
 * Serialise for a <script type="application/ld+json"> element. Escapes every character that could close the
 * element or break out of it (< > &) plus the two line separators that are valid JSON but not valid JavaScript.
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .split(String.fromCharCode(0x2028)).join("\\u2028")
    .split(String.fromCharCode(0x2029)).join("\\u2029");
}
