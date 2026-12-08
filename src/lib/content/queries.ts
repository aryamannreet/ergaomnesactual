/**
 * Public GROQ queries. Rules:
 *  - explicit field lists only (allow-list); no `...` spreads of documents;
 *  - published perspective (the client has no token);
 *  - anonymous bylines never dereference a person;
 *  - consent flags gate name, bio and photo;
 *  - nothing here can reach real identity data, which is not stored in Sanity.
 */
/** A treatedImage object (image, alt, credit, treatment) projected flat. */
const TREATED = `{ "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, alt, credit, treatment }`;

const PERSON = `{
  _id, displayName, kind, "slug": slug.current, role, tier, sortOrder,
  "nameConsent": consent.name == true,
  "bio": select(consent.bio == true => bio),
  "photo": select(consent.photo == true && defined(photo.image.asset) => photo${TREATED}),
  "section": section->name,
  "links": links[]{ label, url }
}`;

const BYLINES = (field: string) => `"bylines": ${field}[]{ creditMode, role, "person": select(creditMode != "anonymous" => person->${PERSON}) }`;

const SECTION = `{ _id, name, "slug": slug.current, description }`;

const PT_BLOCK = `{
  _key, _type, style, listItem, level,
  children[]{ _key, _type, text, marks },
  markDefs[]{ _key, _type, "ref": coalesce(term._ref, citation._ref), "href": href },
  quote, highlight, attribution, caption,
  "rows": rows[]{ "cells": cells },
  "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, alt, credit, treatment
}`;

const PUBLISHED_ARTICLE = `_type == "article" && status == "published" && defined(slug.current) && defined(publishedAt) && publishedAt <= now()`;
const PUBLISHED_PAPER = `_type == "paper" && defined(slug.current) && (status == "published" || publicPipeline == true)`;

const ARTICLE_LIST = `{
  _id, "slug": slug.current, title, label, lede, publishedAt, updatedAt, featured,
  "bodyChars": length(pt::text(body)),
  "section": section->${SECTION},
  "hero": select(defined(heroImage.image.asset) => heroImage${TREATED}),
  ${BYLINES("bylines")}
}`;

const PAPER_LIST = `{
  _id, "slug": slug.current, title, abstract, keywords, publishedAt, submittedAt,
  "published": status == "published",
  "section": section->${SECTION},
  ${BYLINES("bylines")},
  "trail": statusTrail[]{ step, date, note },
  "versions": versions[]{ number, date, changeNote },
  "reviewerCount": count(*[_type == "review" && paper._ref == ^._id && creditReviewer == true && status == "submitted"]),
  "pdfUrl": select(status == "published" => pdf.asset->url),
  licence, doi,
  "bodyChars": select(status == "published" => length(pt::text(body)))
}`;

const GALLERY_PUBLISHABLE = `_type == "galleryItem" && status == "published" && takedownHold != true && defined(file.asset) && defined(alt) && defined(credit) && defined(licence) && defined(verificationNote) && defined(secondReader) && consent.atRiskReviewed == true`;

export const QUERIES = {
  sections: { tags: ["section"], groq: `*[_type == "section" && defined(slug.current)] | order(order asc, name asc) ${SECTION}` },
  people: { tags: ["person"], groq: `*[_type == "person" && active != false && defined(slug.current) && consent.name == true] | order(sortOrder asc, displayName asc) ${PERSON}` },
  articleList: { tags: ["article", "person", "section"], groq: `*[${PUBLISHED_ARTICLE}] | order(publishedAt desc) ${ARTICLE_LIST}` },
  articleBySlug: {
    tags: ["article", "person", "section"],
    groq: `*[_type == "article" && status == "published" && publishedAt <= now() && ($slug == slug.current || $slug in slugHistory)][0]{
      _id, "slug": slug.current, title, label, lede, publishedAt, updatedAt, featured,
      "bodyChars": length(pt::text(body)),
      "section": section->${SECTION},
      "hero": select(defined(heroImage.image.asset) => heroImage${TREATED}),
      ${BYLINES("bylines")},
      "body": body[] ${PT_BLOCK},
      disclosure, nothingToDisclose,
      "citationRefs": citations[]._ref,
      "relatedIds": related[]._ref,
      "factCheckedAt": checklist.factCheckedAt,
      "secondReader": select(checklist.secondReader->consent.name == true => checklist.secondReader->displayName)
    }`,
  },
  paperList: { tags: ["paper", "person", "review"], groq: `*[${PUBLISHED_PAPER}] | order(coalesce(submittedAt, publishedAt) asc) ${PAPER_LIST}` },
  paperBySlug: {
    tags: ["paper", "person", "review"],
    groq: `*[_type == "paper" && (status == "published" || publicPipeline == true) && ($slug == slug.current || $slug in slugHistory)][0]{
      _id, "slug": slug.current, title, abstract, keywords, publishedAt, submittedAt,
      "published": status == "published",
      "section": section->${SECTION},
      ${BYLINES("bylines")},
      "trail": statusTrail[]{ step, date, note },
      "versions": versions[]{ number, date, changeNote },
      "reviewers": *[_type == "review" && paper._ref == ^._id && creditReviewer == true && status == "submitted"]{
        "name": coalesce(reviewerPerson->displayName, reviewerName),
        "comments": select(publishComments == true => comments)
      },
      "reviewerCount": count(*[_type == "review" && paper._ref == ^._id && creditReviewer == true && status == "submitted"]),
      "pdfUrl": select(status == "published" => pdf.asset->url),
      licence, doi,
      "bodyChars": select(status == "published" => length(pt::text(body))),
      "body": select(status == "published" => body[] ${PT_BLOCK}),
      "citationRefs": select(status == "published" => citations[]._ref)
    }`,
  },
  glossary: { tags: ["glossaryTerm"], groq: `*[_type == "glossaryTerm" && defined(slug.current)] | order(term asc){ _id, term, "slug": slug.current, definition, source }` },
  citationsByIds: { tags: ["citation"], groq: `*[_type == "citation" && _id in $ids]{ _id, type, source, pinpoint, url, archivedUrl, accessDate, notAvailableOnline }` },
  noticesFor: { tags: ["notice"], groq: `*[_type == "notice" && target._ref == $id] | order(date desc){ _id, kind, date, text, showAtTop }` },
  pageBySlug: {
    tags: ["page"],
    groq: `*[_type == "page" && status == "published" && ($slug == slug.current || $slug in slugHistory)][0]{
      _id, title, "slug": slug.current, themeOverride, lastUpdatedDate,
      "seoTitle": seo.title, "seoDescription": seo.description,
      "blocks": blocks[]{
        _key, _type, eyebrow, heading, lede, text, kind, date, label, href, caption, mode, count, tiers,
        embedUrl, embedTitle, quote, highlight, attribution, alt, credit, treatment, header,
        "sectionSlug": section->slug.current,
        "manualIds": manual[]._ref,
        "imageUrl": image.asset->url, "imageW": image.asset->metadata.dimensions.width, "imageH": image.asset->metadata.dimensions.height,
        "body": body[] ${PT_BLOCK}, "left": left[] ${PT_BLOCK}, "right": right[] ${PT_BLOCK},
        "items": items[]{ _key, question, "answer": answer[] ${PT_BLOCK} },
        "rows": rows[]{ "cells": cells }
      }
    }`,
  },
  pageSlugs: { tags: ["page"], groq: `*[_type == "page" && status == "published" && defined(slug.current)].slug.current` },
  galleryStrip: {
    tags: ["galleryItem"],
    groq: `*[${GALLERY_PUBLISHABLE}] | order(date desc)[0...$limit]{ _id, title, credit, caption, "image": { "url": file.asset->url, "w": file.asset->metadata.dimensions.width, "h": file.asset->metadata.dimensions.height, alt, credit, treatment } }`,
  },
  galleryAll: {
    tags: ["galleryItem", "article"],
    groq: `*[${GALLERY_PUBLISHABLE}] | order(date desc){ _id, title, form, credit, place, date, caption, licence, "image": { "url": file.asset->url, "w": file.asset->metadata.dimensions.width, "h": file.asset->metadata.dimensions.height, alt, credit, treatment }, "relatedTitle": relatedArticles[0]->title, "relatedSlug": select(relatedArticles[0]->status == "published" => relatedArticles[0]->slug.current) }`,
  },
  wantedTopics: {
    tags: ["wantedTopic"],
    groq: `*[_type == "wantedTopic" && active != false && (!defined(claimedByPitchId) || claimExpiresAt < now())] | order(deadline asc){ _id, title, "section": section->name, length, deadline }`,
  },
  homeConfig: {
    tags: ["settings", "article"],
    groq: `*[_id == "settings"][0].homepage{ "leadId": leadStory._ref, "featuredIds": featuredArticles[]._ref, sections }`,
  },
} as const;

export type QueryName = keyof typeof QUERIES;
