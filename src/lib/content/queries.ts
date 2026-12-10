import { EFFECTIVE_BRANCH } from "./branch";

/**
 * Public GROQ queries. Rules:
 *  - explicit field lists only (allow-list); no `...` spreads of documents;
 *  - published perspective (the client has no token);
 *  - anonymous bylines never dereference a person;
 *  - consent flags gate name, bio and photo;
 *  - nothing here can reach real identity data, which is not stored in Sanity.
 */
/** A treatedImage object (image, alt, credit, treatment) projected flat. */
export const TREATED = `{ "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, alt, credit, treatment }`;

const PERSON = `{
  _id, displayName, kind, "slug": slug.current, role, tier, sortOrder, editorialTeam,
  "nameConsent": consent.name == true,
  "bio": select(consent.bio == true => bio),
  "photo": select(consent.photo == true && defined(photo.image.asset) => photo${TREATED}),
  "section": section->name,
  "links": links[]{ label, url }
}`;

export const BYLINES = (field: string) => `"bylines": ${field}[]{ creditMode, role, "person": select(creditMode != "anonymous" => person->${PERSON}) }`;
export const CREATIVE_CREDITS = `"creativeCredits": creativeCredits[
  person->consent.name == true && person->active != false &&
  !(person._ref in coalesce(^.bylines[creditMode == "anonymous"].person._ref, []))
]{ role, "name": person->displayName, "slug": person->slug.current }`;

export const SECTION = `{ _id, name, "slug": slug.current, description }`;
export const MEDIUM = `"medium": select(medium->visible != false => medium->{ name, "slug": slug.current })`;

export const PT_BLOCK = `{
  _key, _type, style, listItem, level,
  children[]{ _key, _type, text, marks },
  markDefs[]{ _key, _type, "ref": coalesce(term._ref, citation._ref), "href": href },
  quote, highlight, attribution, caption,
  "rows": rows[]{ "cells": cells },
  "url": image.asset->url, "w": image.asset->metadata.dimensions.width, "h": image.asset->metadata.dimensions.height, alt, credit, treatment
}`;

export const PUBLISHED_ARTICLE = `_type == "article" && status == "published" && defined(slug.current) && defined(publishedAt) && dateTime(publishedAt) <= dateTime(now())`;
const PUBLISHED_PAPER = `_type == "paper" && defined(slug.current) && (status == "published" || publicPipeline == true)`;

const ARTICLE_LIST = `{
  _id, "slug": slug.current, title, label, lede, publishedAt, updatedAt, featured, "branch": ${EFFECTIVE_BRANCH},
  "bodyChars": length(pt::text(body)),
  "section": section->${SECTION},
  "hero": select(defined(heroImage.image.asset) => heroImage${TREATED}),
  ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS}
}`;

const PAPER_LIST = `{
  _id, "slug": slug.current, title, abstract, keywords, publishedAt, submittedAt, "branch": ${EFFECTIVE_BRANCH},
  "published": status == "published",
  "section": section->${SECTION},
  ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS},
  "trail": statusTrail[]{ step, date, note },
  "versions": versions[]{ number, date, changeNote },
  "reviewerCount": count(*[_type == "review" && paper._ref == ^._id && creditReviewer == true && status == "submitted"]),
  "pdfUrl": select(status == "published" => pdf.asset->url),
  licence, doi,
  "bodyChars": select(status == "published" => length(pt::text(body)))
}`;

export const ARTICLE_PREVIEW = `{
  _id, "slug": coalesce(slug.current, "draft"), title, label, lede,
  "publishedAt": coalesce(publishedAt, _createdAt), updatedAt, featured,
  "branch": ${EFFECTIVE_BRANCH}, "bodyChars": length(pt::text(body)),
  "section": section->${SECTION}, "hero": heroImage${TREATED},
  ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS}, "body": body[] ${PT_BLOCK},
  disclosure, nothingToDisclose, "citationRefs": citations[]._ref, "relatedIds": related[]._ref
}`;

export const PAPER_PREVIEW = `{
  _id, "slug": coalesce(slug.current, "draft"), title, "abstract": coalesce(abstract, ""), keywords, publishedAt, submittedAt,
  "branch": ${EFFECTIVE_BRANCH}, "published": status == "published", "section": section->${SECTION},
  ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS},
  "trail": statusTrail[]{ step, date, note }, "versions": versions[]{ number, date, changeNote },
  "pdfUrl": pdf.asset->url, licence, doi, "bodyChars": length(pt::text(body)), "body": body[] ${PT_BLOCK}, "citationRefs": citations[]._ref
}`;

export const HOME_PROJECTION = `{
  "leadId": leadStory._ref, "featuredIds": featuredArticles[]._ref, sections, v2Sections,
  "feature": feature._ref, "originals": originals[]._ref, "publications": publications[]._ref, "collections": collections[]._ref
}`;

export const CREATIVE_PROJECTION = `"id": _id, "slug": slug.current, title, description, "branch": ${EFFECTIVE_BRANCH},
  format, publishedAt, featured, tags, "section": section->${SECTION}, "cover": cover${TREATED}, ${MEDIUM}, ${BYLINES("bylines")}, ${CREATIVE_CREDITS}`;
export const COLLECTION_PROJECTION = `"id": _id, "slug": slug.current, title, identifier, premise, description, releaseDate, ongoing, "cover": cover${TREATED}, ${CREATIVE_CREDITS}`;
const PUBLIC_CREATIVE = `_type == "creativeWork" && status == "published" && defined(slug.current) && dateTime(publishedAt) <= dateTime(now())`;
const PUBLIC_COLLECTION = `_type == "collection" && status == "published" && defined(slug.current) && releaseDate <= string(now())[0...10]`;
const SEO = `"seoTitle": seo.title, "seoDescription": seo.description`;
/** Extra list fields the Originals cards need (counts and flags only, so the list stays light). */
export const ORIGINALS_LIST_EXTRA = `duration, dimensions, place, year, "imageCount": count(images), "captioned": defined(captions.asset), "hasVideo": defined(video.asset) || defined(videoUrl), "hasAudio": defined(audio.asset)`;
export const WORK_DETAILS = `dimensions, duration, place, year, camera, role, tools, series, sources[]{label, url}, videoUrl, peaks, "poster": poster${TREATED}, credit, captionLanguage, trackInfo, licence, externalUrl, ${SEO},
  "video": video.asset->url, "audio": audio.asset->url, "captions": captions.asset->url,
  images[]{_key, caption, "image": artwork${TREATED}}, "body": body[] ${PT_BLOCK}, "transcript": transcript[] ${PT_BLOCK}`;
export const COLLECTION_DETAILS = `${SEO}, "workIds": works[]._ref, "featuredId": featuredWork._ref,
  composition, grouping, coverPalette, headline, sectionOrder, "introduction": introduction[] ${PT_BLOCK}, "notes": notes[] ${PT_BLOCK}`;

const GALLERY_PUBLISHABLE = `_type == "galleryItem" && status == "published" && takedownHold != true && defined(file.asset) && defined(alt) && defined(credit) && defined(licence) && defined(verificationNote) && defined(secondReader) && consent.atRiskReviewed == true`;

export const QUERIES = {
  sections: { tags: ["section"], groq: `*[_type == "section" && defined(slug.current)] | order(order asc, name asc) ${SECTION}` },
  people: { tags: ["person"], groq: `*[_type == "person" && active != false && defined(slug.current) && consent.name == true] | order(sortOrder asc, displayName asc) ${PERSON}` },
  articleList: { tags: ["article", "person", "section", "medium"], groq: `*[${PUBLISHED_ARTICLE}] | order(publishedAt desc) ${ARTICLE_LIST}` },
  articleBySlug: {
    tags: ["article", "person", "section", "medium"],
    groq: `*[_type == "article" && status == "published" && publishedAt <= now() && ($slug == slug.current || $slug in slugHistory)][0]{
      _id, "slug": slug.current, title, label, lede, publishedAt, updatedAt, featured, "branch": ${EFFECTIVE_BRANCH},
      "bodyChars": length(pt::text(body)),
      "section": section->${SECTION},
      "hero": select(defined(heroImage.image.asset) => heroImage${TREATED}),
      ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS},
      "body": body[] ${PT_BLOCK},
      disclosure, nothingToDisclose,
      "citationRefs": citations[]._ref,
      "relatedIds": related[]._ref,
      "factCheckedAt": checklist.factCheckedAt,
      "secondReader": select(checklist.secondReader->consent.name == true => checklist.secondReader->displayName)
    }`,
  },
  paperList: { tags: ["paper", "person", "review", "medium", "section"], groq: `*[${PUBLISHED_PAPER}] | order(coalesce(submittedAt, publishedAt) asc) ${PAPER_LIST}` },
  paperBySlug: {
    tags: ["paper", "person", "review", "medium", "section"],
    groq: `*[_type == "paper" && (status == "published" || publicPipeline == true) && ($slug == slug.current || $slug in slugHistory)][0]{
      _id, "slug": slug.current, title, abstract, keywords, publishedAt, submittedAt, "branch": ${EFFECTIVE_BRANCH},
      "published": status == "published",
      "section": section->${SECTION},
      ${BYLINES("bylines")}, ${MEDIUM}, ${CREATIVE_CREDITS},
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
  noticesFor: { tags: ["notice", "person"], groq: `*[_type == "notice" && target._ref == $id] | order(date desc){
    _id, kind, date, text, showAtTop, amendment, version, "editor": select(responsibleEditor->consent.name == true => responsibleEditor->displayName)
  }` },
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
    groq: `*[_id == "settings"][0].homepage${HOME_PROJECTION}`,
  },
  originalsMediums: {
    tags: ["medium"],
    groq: `*[_type == "medium" && visible != false && originalsSection == true && defined(slug.current)] | order(coalesce(order, 100) asc, name asc){
      "slug": slug.current, name, description
    }`,
  },
  creativeList: {
    tags: ["creativeWork", "medium", "person", "section"],
    groq: `*[${PUBLIC_CREATIVE}] | order(publishedAt desc){${CREATIVE_PROJECTION}}`,
  },
  originalsCreativeList: {
    tags: ["creativeWork", "medium", "person", "section"],
    groq: `*[${PUBLIC_CREATIVE}] | order(publishedAt desc){${CREATIVE_PROJECTION}, ${ORIGINALS_LIST_EXTRA}}`,
  },
  creativeDetail: {
    tags: ["creativeWork", "medium", "person", "section"],
    groq: `*[${PUBLIC_CREATIVE} && ($slug == slug.current || $slug in slugHistory)][0]{${CREATIVE_PROJECTION}, ${WORK_DETAILS}}`,
  },
  collectionList: {
    tags: ["collection", "person"],
    groq: `*[${PUBLIC_COLLECTION}] | order(releaseDate desc){${COLLECTION_PROJECTION}}`,
  },
  collectionDetail: {
    tags: ["collection", "person"],
    groq: `*[${PUBLIC_COLLECTION} && ($slug == slug.current || $slug in slugHistory)][0]{${COLLECTION_PROJECTION}, ${COLLECTION_DETAILS}}`,
  },
  indexedWorkIds: {
    tags: ["article", "paper", "creativeWork", "collection"],
    groq: `*[(${PUBLIC_CREATIVE} || ${PUBLIC_COLLECTION} || ${PUBLISHED_ARTICLE} || (_type == "paper" && status == "published")) &&
      (pt::text(body) match $words || pt::text(transcript) match $words || pt::text(introduction) match $words || pt::text(notes) match $words)]._id`,
  },
} as const;

export type QueryName = keyof typeof QUERIES;
