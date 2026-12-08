# Erga Omnes: staged Claude Code setup

How to use:
1. Create an empty project folder and put the exported design system in `/design`.
2. Save PART 1 as `CLAUDE.md` in the project root. Claude Code reads it at the start of every session.
3. Paste ONE stage prompt from PART 2 per session. Approve the result, then use `/clear` or start a new session before the next stage.

---

# PART 1: CLAUDE.md (save as a file, paste once)

# Erga Omnes (ErgaOmnes.in)

Student media house on international law, legal philosophy, politics and activism. The owner is a non-developer, so everything must be editable from an admin panel with no code changes.

## Standing rules
- Do ONLY the stage you are given. Never start the next stage. When done, stop and report: what changed, what you tested, what you could not verify. Keep reports short.
- Never claim something works unless you ran it.
- Ask before adding a paid service or an unlisted dependency.
- Never deploy to production. Prepare it and give me the exact steps; I deploy.
- Do not invent legal text (Terms, Privacy, anonymity wording). Use placeholders marked `NEEDS LEGAL REVIEW`.
- Read only what the stage needs from `/design`. Open a component's preview.html only when building that component.
- If `/design` and this file disagree, ask me.

## Source of truth: /design
README.md, tokens.json, layout.md, motion.md, imagery.md, dynamic-site.md, authors.md, gallery.md, admin-and-security.md, components/*/README.md + preview.html.
- Brutalist legal look: square corners, thick borders, hard offset shadows (red on hover), highlighter yellow once per screen, Concrete and Night themes.
- Fonts: Archivo Black, Source Serif 4, JetBrains Mono.
- Generate CSS variables from tokens.json. Plain CSS, no UI framework. Never hard-code colors, sizes or fonts.
- Motion is weighted and composed. Respect `prefers-reduced-motion`.

## Stack
Next.js (App Router, TypeScript, server components by default), Sanity CMS with Studio embedded at `/studio` (the admin panel), Vercel, Buttondown (double opt-in newsletter), Resend (email). Free tiers where possible; tell me the cost of anything not free.

## Pages (all editable, none hard-coded)
Home, Writing (tabs: Articles | Papers), Article, Paper, Team, Gallery, Write for Us, About, Contact, Newsletter, Search, 404, and any page I create later (Terms, Privacy, Disclaimer, Editorial Policy, Corrections Policy).

## Admin requirements
1. Every user-facing string (headings, labels, buttons, footer, form messages, notices, errors, empty states) comes from a Site text record.
2. All pages editable; new pages creatable via a page builder with ordered blocks (hero, rich text, image, pull quote, two columns, FAQ, team grid, article list, gallery strip, newsletter signup, call to action, table, embed, notice, divider). Page has slug, SEO title/description, share image, status. Reserve system slugs so a page cannot shadow them.
3. Navigation, footer, ticker, homepage sections, social links, newsletter copy and SEO defaults are editable.
4. Design tokens are defined in code, not editable in the admin.
5. Content types per /design/dynamic-site.md: Article, Paper, Review, Person, Identity (restricted), Glossary term, Citation, Notice, Pitch, Wanted topic, Gallery item, Correction request, Event, Section, Ticker item, Page, Site text, Settings. Subscribers live in Buttondown.
6. Workflow: Draft, In edit, Fact-check, Ready, Scheduled, Published. Scheduled publishing, revision history, non-indexable preview URLs.
7. Roles: Admin, Editor-in-Chief, Editor, Fact-checker, Contributor (own drafts only). Enforce server-side.
8. Dashboard: pitches awaiting reply, drafts per stage, scheduled items, correction requests, wanted topics, subscriber count.
9. Corrections append a visible Notice and a dated log entry; they never silently overwrite.

## Anonymity
- Person has creditMode: real | pen | anonymous.
- Real identity and contact details live in a separate restricted Identity type, readable only by Admin and Editor-in-Chief. Public queries, search index, feeds, OG images, structured data and templates must never read it.
- Anonymous pieces show "Anonymous contributor", no link or bio. Pen names get one author page.
- Strip EXIF and document metadata on upload; real names never in file names.
- No IP, user agent or form-content logging on pitch, sign-in and anonymous flows beyond rate limiting.
- Members may set a display name separate from sign-in email.
- Write For Us form has a "How should we credit you?" radio, changeable until publication.
- Encrypted-contact text on Write For Us is admin-editable.
- Never promise absolute secrecy; use wording from /design/authors.md.

## Gallery rules
Team-only upload. Credit, consent flag, EXIF stripped, alt text, verification note. No minors' faces without documented guardian consent. No identifiable people at risk. Takedown by email. No public report button.

## Security
- Secrets in env vars only; commit `.env.example` with names only.
- HSTS, strict CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors none.
- Validate and sanitize all input server-side (zod). Rich text as structured data (Portable Text); no raw user HTML.
- Rate limiting; honeypot plus Cloudflare Turnstile on pitch, contact and newsletter forms.
- Verify webhook signatures; revalidation endpoints need a secret.
- Upload allow-list for type and size; re-encode images.
- Least-privilege tokens; separate preview and production datasets.
- Double opt-in newsletter, easy unsubscribe, no tracking pixels, analytics off by default.
- Scheduled dataset backups and documented restore.
- Dependency audit in CI. No dangerouslySetInnerHTML except via a vetted sanitizer.

## Quality
WCAG AA, visible focus, keyboard navigable, semantic HTML, skip link, required alt text. Margin column collapses to inline notes on mobile. Static generation with on-demand revalidation, optimized images, no layout shift. SEO: meta, canonical, sitemap, RSS (articles only), JSON-LD respecting credit mode, OG images. Lint, type-check and build must pass.

---

# PART 2: Stage prompts (one per session)

## Stage 1: Plan (use the strongest model)
```
Do Stage 1 only. Read CLAUDE.md, /design/README.md, tokens.json, dynamic-site.md and admin-and-security.md. Write no application code. Produce PLAN.md with: (1) your understanding in 10 lines, (2) any conflicts or gaps in /design, (3) folder structure, (4) the Sanity schema as a field list per content type, (5) roles and permission matrix, (6) how the restricted Identity type is isolated, (7) the cost of every service. Then stop.
```

## Stage 2: Foundation
```
Do Stage 2 only. Follow PLAN.md. Build: project setup, tokens.json to CSS variables, fonts, layout shell, Masthead with ticker, footer, Concrete/Night toggle, Site text and Settings records, Sanity Studio at /studio with the five roles, Button, Tag and Notice components. Open only the READMEs and previews of those components. Add lint, type-check and a basic test. Then stop.
```

## Stage 3: Content and pages
```
Do Stage 3 only. Build all content types, the Article page (rail, reading column, margin), Marginalia, Citations, AuthorBio, PullQuote, ArticleCard, Writing index with Articles and Papers tabs, Paper page, Team page, Home, and the page builder with custom pages and reserved slugs. Seed a few clearly fake sample records. Open each component's preview only when building it. Then stop.
```

## Stage 4: Community and forms
```
Do Stage 4 only. Build the Write For Us page with the pitch form (including the credit-mode radio), pitch records and private status link, wanted topics, newsletter signup via Buttondown double opt-in, contact form via Resend, and the Gallery with filters and lightbox. Server-side validation on every form. Use placeholder text marked NEEDS LEGAL REVIEW for any legal wording. Then stop.
```

## Stage 5: Security and anonymity hardening (use the strongest model)
```
Do Stage 5 only. Implement every item in CLAUDE.md's Security and Anonymity sections: headers and CSP, rate limiting, honeypot plus Turnstile, webhook signatures, upload re-encoding and metadata stripping, no-log rules on anonymous flows, Identity access audit. Add tests, including an automated check that no Identity field can appear in any public page, API response, feed, sitemap, search index or OG image. Write SECURITY.md listing what is done and what a human must still verify. Then stop.
```

## Stage 6: Launch checklist
```
Do Stage 6 only. Add sitemap, RSS, JSON-LD, OG images, Playwright smoke tests for every page, backup export and a documented restore. Write README.md in plain language for a non-developer: how to edit text, create a page, publish an article, handle a pitch, post a correction. Write DEPLOY.md with the exact steps for Vercel, Sanity, Buttondown, Resend, Turnstile and the ErgaOmnes.in DNS records. Do not deploy. Then stop.
```

---

Suggested models: Stage 1 and 5 on Opus 5.5; Stages 2 to 4 and 6 on Sonnet 5.5; small tweaks on Haiku 5.5.
