# Dynamic website rules

The Erga Omnes website must be **fully dynamic**. Nothing in a page template is hand-written content. Pages are assembled from data, so the team can publish, correct and reorganize without a developer or a redeploy. Admin panel and security requirements are in their own section. This section is a requirement on whoever builds the site; the website itself is not part of this design system.

## Principles

1. **Content is data.** Articles, authors, team members, contributors, advisers, terms, citations, notices, sections and navigation live in a content store (a headless CMS or database), not in template files.
2. **Components render data.** Every component in this system takes its content from a record. Changing a record changes every page that shows it.
3. **Computed, not typed.** Counts, contributor lists, "latest piece", reading time, related pieces, tag pages, the glossary page and the archive are generated from records. Nobody maintains them by hand.
4. **Write once, show everywhere.** A glossary term, an author bio or a citation is defined once and reused. Correcting it corrects it everywhere.
5. **Every change is visible and logged.** Corrections and updates are records with dates, shown on the page and in the corrections log, and are never silent.
6. **The design system is the only styling source.** Pages use `tokens.css` and the component styles. No page defines its own colors, fonts or spacing.

## Content model

| Record | Key fields | Used by |
| --- | --- | --- |
| Article | title, slug, label (Explainer, Analysis, Opinion, Guide), section, lede, body, hero image and credit, author ids, published date, updated date, status, reading time (computed) | Article Page, Article Card, archive, feeds |
| Person | public profile: display name or pen name, slug, role, tier (core, editor, adviser, contributor, member), photo, bio, links, credit mode (real name, pen name, anonymous), consent flag, active flag. Real identity and contact details live in a separate restricted record that public queries can never return | Team Page, Author Bio, bylines |
| Glossary term | term, definition (max 30 words), source, reviewed by | Marginalia, glossary page |
| Citation | type (court, statute, treaty, resolution, report, article, interview, other), source text, pinpoint, link, archived link, access date | The record, inline numbers |
| Notice | kind (correction, editor's note, disclosure, disclaimer), date, text, article id | Notice |
| Paper | title, slug, authors, abstract, keywords, body, status history (submitted, under review, revised, published), versions, reviewers, PDF, licence, DOI | Paper Page, Writing Index, citation export |
| Review | paper id, reviewer id, status, comments, publish-with-permission flag | Paper Page (reviewer credit) |
| Pitch | author, track, section, working title, pitch text, status (received, in review, accepted, draft due, editing, scheduled, published), assigned editor and mentor, dates | Write For Us tracker, editor queue |
| Wanted topic | title, section, length, deadline, claimed by, claim expiry | Write For Us board |
| Gallery item | file, form (photography, poster, zine, illustration, video, document), title, credit, place, date, caption, licence, consent flags, verification note, status, related articles | Gallery, Image Treatment |
| Correction request | target (article or paper), details, sender, status, resolution | Corrections queue, corrections log |
| Event | title, date, place or link, description, RSVP list | Events listing |
| Section | name, slug, description, order | Navigation, archive filters |
| Ticker item | citation text, link, expiry | Masthead ticker |
| Subscriber | email, consent date, status | Newsletter form |

## What must be dynamic

- **Article page:** terms placed in the margin from the glossary; citation numbers and the record built from citation records; notices, byline, author block and related pieces looked up by id.
- **Writing page:** the Articles and Papers tabs are queries on article and paper records, with shared section filters and search; counts are computed; the active tab, filter and search live in the URL.
- **Paper page:** the status trail, versions and reviewer credit come from the paper record; citation export (BibTeX, RIS) is generated from its fields.
- **Write For Us:** wanted topics come from records and can be claimed; each pitch becomes a record whose status drives the writer's tracker; editors see a queue sorted by age.
- **Gallery:** tiles, filters and lightbox are generated from gallery item records; uploads are made only by the team in the admin panel.
- **Team page:** people grouped by tier; the contributor list and piece counts computed from published articles; filter chips built from the sections list.
- **Archive and search:** filter by section, label, author, date and term; full-text search over titles, ledes, body and citations; results update without a page reload.
- **Masthead:** navigation from the sections list; ticker from recent citations.
- **Home page:** lead story and cards chosen by editors (a "featured" flag) or by date; no hard-coded layout.
- **Newsletter:** the subscriber form writes to the list, and the weekly digest is generated from the week's published articles.
- **Feeds and sharing:** RSS and Atom, Open Graph images and link previews generated per article from its title, label and hero image.
- **Theme:** Concrete or Night follows `prefers-color-scheme` and a visible toggle, remembered per visitor.

## Editing workflow

Draft, review (second reader), fact-check checklist signed off, scheduled, published. Each step is a status on the article record. Roles: Editor-in-Chief publishes; section editors and contributors draft; the fact-check lead signs off. Past versions are kept so a correction can show what changed.

## Quality requirements

- **Performance:** pages render from static or cached output regenerated when records change; the largest content paint under 2.5 seconds on a mid-range phone.
- **Accessibility:** WCAG 2.2 AA; every interactive element reachable by keyboard; visible 4px focus; alt text required before an image can be published; marginalia usable without hover.
- **SEO:** semantic headings, one `h1` per page, structured data for articles and authors, clean slugs, canonical URLs, an XML sitemap.
- **Privacy:** collect only what the product needs; subscriber consent recorded; analytics without third-party tracking where possible. Have a qualified person review the privacy notice before launch.
- **Portability:** content exportable at any time as Markdown and JSON, so the outlet can change platforms without losing its archive.
- **Resilience:** content survives a handover. Admin access is held by at least two people, with two-factor authentication on every account.

## Handover to a builder

Give them this design system, the content model above, the page list (Home, Writing with Articles and Papers tabs, Article, Paper, Archive, Section, Gallery, Team, Author, Glossary, Standards, Write for us, Events, Contact), and the rule that no page may carry content or style that is not in a record or a token.
