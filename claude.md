# Build prompt: Erga Omnes (ErgaOmnes.in)

Paste everything below the line into Claude Code, run from an empty project folder.

**Before you start:** export the Erga Omnes design system into a folder called `/design` inside the project (README.md, tokens.json, the section .md files, components/*/preview.html). Claude Code should treat `/design` as the source of truth for look, behavior and content rules.

---

## ROLE AND GOAL

You are building the complete website for **Erga Omnes**, a student media house on international law, legal philosophy, politics and activism. The owner is a mostly solo founder who is not a developer, so the site must be fully editable from an admin panel with no code changes. Build it in stages, and stop for my approval at the end of each stage.

## SOURCE OF TRUTH

Read `/design` first (README.md, tokens.json, layout.md, motion.md, imagery.md, dynamic-site.md, authors.md, gallery.md, admin-and-security.md, and every components/*/README.md + preview.html). Follow it exactly:
- Brutalist legal look: square corners, thick borders, hard offset shadows (red on hover), highlighter yellow once per screen, Concrete and Night themes.
- Fonts: Archivo Black (display), Source Serif 4 (serif), JetBrains Mono (mono).
- Generate CSS variables from tokens.json. Plain CSS, no UI framework. Never hard-code colors, sizes or fonts.
- Motion is weighted and composed, never fast or bouncy. Respect `prefers-reduced-motion`.
- If the design files and this prompt disagree, ask me.

## STACK (change only if you can justify it)

- Next.js (App Router, TypeScript), server components by default
- Sanity CMS with the Studio embedded at `/studio` (this is the admin panel)
- Hosting: Vercel. Newsletter: Buttondown (double opt-in). Transactional email: Resend
- Free tiers where possible. Tell me the cost of anything that is not free

## PAGES (all editable, none hard-coded)

Home, Writing (tabs: Articles | Papers), Article, Paper, Team, Gallery, Write for Us, About, Contact, Newsletter, Search, 404, plus any page I create later (for example Terms, Privacy, Disclaimer, Editorial Policy, Corrections Policy). Layouts and anatomy are in `/design/layout.md` and the component previews.

Key components to build from the previews: Masthead (ticker), ArticleCard, ArticlePage (3 columns: rail, reading column, margin), Marginalia (glossary terms in the side margin), Citations, Notice (correction, editor's note, disclosure, disclaimer), AuthorBio, PullQuote, TeamPage, WritingIndex, PaperPage (status trail, abstract, cite as BibTeX/RIS, versions, reviewers), WriteForUs, Gallery (filters, lightbox, no report button), Button set, Tag, ImageTreatment, SocialCard, Motion.

## ADMIN PANEL REQUIREMENTS

The admin must let me control everything without touching code:
1. **All text is editable.** Every heading, label, button, footer line, form message, notice, error message and empty state comes from a "Site text" record. No user-facing string is hard-coded.
2. **All pages are editable, and I can create new pages** (Terms, Privacy, etc.) with a page builder: ordered blocks (hero, rich text, image, pull quote, two columns, FAQ, team grid, article list, gallery strip, newsletter signup, call to action, table, embed, notice, divider). Page has slug, SEO title/description, share image, status, theme override. Reserve system slugs (`studio`, `api`, `writing`, `team`, `gallery`, `write-for-us`, etc.) so a page cannot shadow them.
3. **Navigation, footer, ticker, homepage sections, social links, newsletter copy, SEO defaults** are all editable.
4. **Design tokens** are read-only in the admin (defined in code from tokens.json). Colors and type are not editable by contributors.
5. **Content types** (see `/design/dynamic-site.md`): Article, Paper, Review, Person, Identity (restricted), Glossary term, Citation, Notice, Pitch, Wanted topic, Gallery item, Correction request, Event, Section, Ticker item, Page, Site text, Settings. Subscribers live in Buttondown, not in the CMS.
6. **Workflow:** Draft → In edit → Fact-check → Ready → Scheduled → Published. Scheduled publishing. Revision history. Preview URLs for drafts that are not indexable.
7. **Roles:** Admin (everything), Editor-in-Chief, Editor, Fact-checker, Contributor (own drafts only, cannot publish). Enforce on the server, not just by hiding buttons.
8. **Dashboard:** pitches awaiting reply, drafts per stage, scheduled items, correction requests, wanted topics, recent subscribers count.
9. **Pitch tracker:** pitches from the Write For Us form arrive as records with status (received, reading, accepted, declined, in progress). A writer can see a status via a private link.
10. **Corrections:** a correction appends a visible Notice and a dated entry to the article's corrections log. It never silently overwrites.

## ANONYMITY AND IDENTITY PROTECTION

- Person has `creditMode`: `real`, `pen`, or `anonymous`.
- Real identity and contact details live in a **separate restricted Identity type**, readable only by Admin and Editor-in-Chief. Public queries, the search index, feeds, OG images, structured data and page templates must never read it.
- Anonymous pieces show "Anonymous contributor" with no author link or bio. Pen names get one author page.
- Strip EXIF and document metadata on upload. Reject uploads whose metadata carries a different name. Real names never appear in file names.
- Do not log IP addresses, user agents or form contents on the pitch, sign-in and anonymous flows beyond what rate limiting needs.
- Members may set a display name separate from their sign-in email.
- The Write For Us form includes a "How should we credit you?" radio (real name / pen name / anonymous contributor), changeable until publication.
- Admin can edit the optional encrypted-contact text on the Write For Us page.
- Log who opens an Identity record, if the CMS allows.
- The site must never promise absolute secrecy. Use the wording in `/design/authors.md`.

## GALLERY RULES

Team-only upload. Each item needs credit, consent flag, EXIF stripped, alt text, and a verification note. No minors' faces without documented guardian consent. No people at risk identifiable. Takedown by email. No public report button.

## SECURITY (non-negotiable)

- Secrets only in environment variables. Commit a `.env.example` with names only. Never commit real keys.
- HTTPS everywhere, HSTS, strict CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame-ancestors none.
- Validate and sanitize all input on the server (zod). Rich text stored as structured data (Portable Text), never raw HTML from users.
- Rate limiting on forms and APIs. Honeypot field plus a bot challenge (Cloudflare Turnstile) on pitch, contact and newsletter forms.
- Signed webhooks only. Verify signatures. Revalidation endpoints require a secret.
- File uploads: type and size allow-list, re-encode images, strip metadata.
- Role checks enforced server-side. Separate preview and production datasets, or tokens with least privilege.
- Double opt-in for the newsletter. Easy unsubscribe. No tracking pixels. Privacy-friendly analytics only, off by default.
- Cookie use minimal; if you add any non-essential cookie, add consent.
- Backups: scheduled export of the dataset, and document how to restore.
- Dependency audit in CI. No `dangerouslySetInnerHTML` except through a vetted sanitizer.
- Add a `SECURITY.md` listing what you did and what remains for a human to verify.

## QUALITY BAR

- Accessible: WCAG AA contrast, visible focus (token `focus`), keyboard navigable, semantic HTML, skip link, alt text required in the CMS, reading-order correct for the 3-column article.
- Responsive: the margin column collapses into inline notes on mobile.
- Fast: static generation with on-demand revalidation, optimized images, no layout shift.
- SEO: titles, meta, canonical URLs, sitemap, RSS (articles only, never identity data), JSON-LD for articles (respecting credit mode), Open Graph images from the SocialCard component.
- Test: unit tests for validation and role guards; a Playwright smoke test for each page; an automated check that no Identity field can reach a public response.
- Lint, type-check and build must pass.

## STAGES (stop after each and wait for my approval)

1. **Plan.** Summarize your understanding, list any conflict or gap in the design files, propose the folder structure and the Sanity schema (field list per type). No code yet.
2. **Foundation.** Project setup, tokens to CSS, fonts, layout shell, Masthead, footer, Concrete/Night theme toggle, Site text and Settings, Sanity Studio with roles.
3. **Content and pages.** All content types, Article and Paper pages, Marginalia, Citations, Notices, AuthorBio, Writing index, Team, Home, page builder with custom pages.
4. **Community and forms.** Write For Us (pitch form with credit mode), pitch tracker, wanted topics, newsletter, contact, Gallery.
5. **Security and anonymity hardening.** Headers, rate limits, bot challenge, Identity isolation, metadata stripping, tests.
6. **Launch checklist.** SEO, analytics decision, backups, DNS and domain steps for ErgaOmnes.in (I will confirm the domain is available and buy it myself), `SECURITY.md`, `README.md` with plain-language editing instructions for a non-developer.

## RULES FOR YOU

- Ask before adding a paid service or a dependency that is not listed.
- Do not deploy to production. Prepare for deployment and tell me the exact steps. I deploy.
- Do not invent legal text (Terms, Privacy, anonymity wording). Create placeholders marked `NEEDS LEGAL REVIEW` and I will have a qualified person write or review them.
- Keep answers short. Report what changed, what you tested, and what you could not verify.
- Never claim something works unless you ran it.
