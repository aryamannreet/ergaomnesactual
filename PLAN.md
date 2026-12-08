# Erga Omnes: Stage 1 plan

Status: DRAFT for owner approval. No application code has been written.
Pricing and platform-limit statements below come from my own knowledge and were not checked live. Items marked **VERIFY** must be confirmed on the vendor's current pricing/docs page before we commit.

---

## 1. Understanding (10 lines)

1. Erga Omnes is a student journal of international law, philosophy, politics and activism. The site must look like a brutalist legal notice and show its working (marginalia, citations, notices, corrections log).
2. The owner is a non-developer. Every string, page, menu, ticker line and homepage slot must be editable in the admin (Sanity Studio at `/studio`) with no code change or redeploy.
3. The site is fully dynamic: components render records; counts, contributor lists, glossary, archive and related pieces are computed, never typed.
4. Two themes (Concrete, Night) come from `tokens.json`; plain CSS variables, no UI framework, tokens read-only in the admin.
5. Content types: Article, Paper, Review, Person, Identity (restricted), Glossary term, Citation, Notice, Pitch, Wanted topic, Gallery item, Correction request, Event, Section, Ticker item, Page, Site text, Settings. Subscribers live in Buttondown.
6. Five roles (Admin, Editor-in-Chief, Editor, Fact-checker, Contributor), enforced server-side, plus a six-step workflow with scheduling, history and non-indexable previews.
7. Anonymity is a core promise: public Person vs restricted Identity, three credit modes, metadata stripping, no-log flows, and wording that never promises absolute secrecy.
8. Gallery is team-curated with credit, consent, verification and alt text enforced before publish.
9. Security is non-negotiable: env-only secrets, strict CSP and headers, zod validation, rate limits, honeypot + Turnstile, signed webhooks, least-privilege tokens, backups, audit in CI.
10. Legal wording (Terms, Privacy, anonymity, community guidelines) is never invented: placeholders marked `NEEDS LEGAL REVIEW`. I do not deploy; I prepare steps and you deploy.

---

## 2. Conflicts and gaps (need your decision where marked ASK)

### A. Blocking or high-risk

| # | Issue | Why it matters | Proposed resolution |
|---|---|---|---|
| A1 | **Sanity cannot hide one document type from some Studio users on the standard plans.** Studio users with a read role can generally query every document in a dataset; per-type or per-document access control is a plan-level feature (**VERIFY**: custom roles / granular access are, to my knowledge, Growth/Enterprise features). | The Identity requirement ("readable only by Admin and Editor-in-Chief") cannot be met by hiding a schema type in the Studio. Hiding in the UI is exactly what CLAUDE.md forbids. | **ASK.** Recommended: keep Identity **outside Sanity** in a small private Postgres (e.g. Neon free tier via Vercel), values encrypted at the application layer, reached only through server routes that check the caller's role and write an audit row. Surfaced inside the Studio as a custom tool ("Identity vault"). Alternative: pay for Sanity plan features that allow restricted types (cost, VERIFY). This adds a dependency not in the stack list, so I need your approval (section 7). |
| A2 | **Pitch records contain a name and email**, but design and CLAUDE.md say editors work pitches while only Admin/EIC may see identity. | An Editor opening a pitch must not see the real name or email. | Split every pitch in two. Sanity `pitch` holds only: pitchId, credit mode, pen name, track, section, working title, pitch text, status, editor/mentor, dates. Name, email and the status-link token hash go to the vault. Editors reply through a server "Reply to writer" action that resolves the email server-side and sends via Resend; the editor never sees the address. |
| A3 | **Contributor "own drafts only"** needs per-user document filters, also a role-plan feature (**VERIFY**). Admin doc itself says to keep admin accounts to 2-3 people and enforce the rest by workflow fields if the plan lacks custom roles. | Hiding buttons is not enforcement. | If custom roles are unavailable: Contributors do not get Studio write access to the main dataset. They draft in a separate **drafts dataset** (or via a gated submission route) and an Editor promotes the draft through a server action that validates it. Real enforcement stays in Sanity tokens + our server routes. Final design depends on the plan chosen. **ASK** (section 7). |
| A4 | **Credit mode location.** CLAUDE.md puts `creditMode` on Person; authors.md says the writer picks per pitch and can change it before publication, and anonymous pieces are not linked to each other. A person-level mode would make all of one writer's pieces anonymous together and would let one anonymous piece reveal another. | Linkability is the main de-anonymisation risk. | `creditMode` lives on each **byline entry of an Article/Paper** (`real` / `pen` / `anonymous`). A Person is public (real or pen profile) and never an "anonymous" person; an anonymous byline stores no Person reference at all. The private vault links the piece to the real author. Person keeps `defaultCreditMode` only as a form default. **ASK** to confirm. |
| A5 | **EXIF / document metadata stripping on Sanity uploads.** Studio uploads go straight from the browser to Sanity's asset store. Sanity does not, to my knowledge, strip EXIF from the stored original, and originals are fetchable by URL. PDFs and "reject if metadata contains a different name" need server-side parsing. | Biggest practical leak path (gallery photos, paper PDFs). | Custom Studio asset source/input that re-encodes images (strip metadata) in the browser **before** upload, plus a server check (webhook on asset create) that scans metadata, quarantines failures and blocks publish. PDFs: re-write via server-side library; if that fails, block publish and require manual clean. I cannot guarantee this is airtight; it goes on the `SECURITY.md` human-verify list. New dependencies to approve: `sharp` (already in Next), `pdf-lib`, `exifr` (or equivalent). |
| A6 | **Strict CSP vs embedded Studio.** The Studio needs inline styles/scripts and Sanity domains. | A single site-wide strict CSP would break `/studio`; a loose one weakens the public site. | Two CSP profiles via middleware: strict, nonce-based for public routes; a relaxed, scoped one for `/studio` only. Studio is `noindex`, `X-Robots-Tag`, no links from the public site. Also: `frame-ancestors 'none'` everywhere except a dedicated `/preview` route that may be framed by the Studio (design doc allows this exception; CLAUDE.md says "none". **ASK** to confirm the exception). |
| A7 | **Gallery contradiction.** CLAUDE.md and gallery.md: team-only upload, no public upload. Gallery README: "Send us your work" form that sends work to the team. | Either public submission exists or it does not. | Recommended: no file upload on the public site at all. "Send us your work" becomes a text form (contact details, description, link to files held by the sender, or an instruction to email) handled like a Pitch. Files are added to the Gallery only by staff. **ASK.** |
| A8 | **Subscriber record vs Buttondown.** Design content model lists a Subscriber record; CLAUDE.md says subscribers live in Buttondown. | Duplicating emails into Sanity would break data-minimisation. | Buttondown only. No subscriber type in Sanity. Dashboard count comes from a server call to Buttondown's API (secret key, cached). Deletion on request is done in Buttondown; documented in README. |

### B. Inconsistencies between files (I will follow the stated default unless you say otherwise)

| # | Inconsistency | Default I will use |
|---|---|---|
| B1 | **Folder name:** CLAUDE.md says `/design`; the actual folder is `Erga Omnes Design System/`. | Rename or symlink to `/design` in Stage 2 (your call; renaming changes nothing in content). Until then I read from the current folder. |
| B2 | **Two CLAUDE.md versions.** Root `claude.md` (long "build prompt", says stop for approval after each stage) differs from PART 1 in `Erga Omnes Staged Prompts.md` (shorter, adds standing rules). | Treat both as binding; where they differ, the stricter rule wins. Do only the stage asked and stop. |
| B3 | **Workflow stages.** CLAUDE.md: Draft, In edit, Fact-check, Ready, Scheduled, Published. dynamic-site.md: draft, review, fact-check, scheduled, published. admin doc: Draft, In review, Scheduled, Published. | CLAUDE.md list (superset). Papers/gallery items get their own extra status fields as their components describe. |
| B4 | **Roles.** Admin doc has 4 roles (no Editor-in-Chief); CLAUDE.md has 5. Dynamic-site says Editor-in-Chief publishes. | 5 roles. Editor-in-Chief publishes and views Identity; Admin does everything. Editors cannot publish (see matrix). **ASK** if Editors should be able to publish. |
| B5 | **Pitch statuses.** CLAUDE.md: received, reading, accepted, declined, in progress. authors.md/dynamic-site: Received, In review, Accepted, Draft due, Editing, Scheduled, Published (no "declined"). | Union: `received, in-review, accepted, declined, draft-due, editing, scheduled, published, withdrawn`. Writer tracker shows a gentle label for `declined`. Wording is Site text. |
| B6 | **Page list.** CLAUDE.md pages: Home, Writing, Article, Paper, Team, Gallery, Write for Us, About, Contact, Newsletter, Search, 404, custom. Design adds Archive, Section, Author, Glossary, Standards, Events, and says "Newsletter" pitch/status pages exist. | Build all as built-in pages: Home, Writing (Articles/Papers tabs), Archive, Section, Article, Paper, Author, Team, Glossary, Standards, Events, Gallery, Write for Us, Pitch status, About, Contact, Newsletter, Search, 404 + custom pages. |
| B7 | **Tokens.** `tokens.json` has an empty `fonts` array (no font files). `tokens.css` already exists though CLAUDE.md says generate CSS from `tokens.json`. Marginalia uses an `h4` style that is not defined in tokens. | Generate `tokens.generated.css` from `tokens.json` in a build script and add a test that compares it with the shipped `tokens.css`. Self-host the three fonts through `next/font` (no Google requests from visitors). `h4`: I propose `h3`-size display at 20px/24px added as a documented token; **ASK**. |
| B8 | **Motion:** Marginalia says highlight wipe in 6 steps; motion.md says wipe is 16 steps. | motion.md wins (16 steps) unless you prefer the component value. |
| B9 | **WCAG level:** CLAUDE.md "WCAG AA"; dynamic-site.md "WCAG 2.2 AA". | 2.2 AA. |
| B10 | **Preview datasets:** CLAUDE.md "separate preview and production datasets, or least-privilege tokens". Free Sanity tier dataset limits are plan-dependent (**VERIFY**). | One production dataset + draft-mode previews with a read token held server-side; a second `staging` dataset only if the plan allows. |

### C. Gaps (not covered by design or prompt)

1. **Member accounts / comments / "Both Sides" debates / reader votes / events RSVP list.** authors.md schedules them for later ("add when readers are regular") and says "no anonymous accounts", but CLAUDE.md lists "Members may set a display name". **Proposed: out of scope for launch.** The Event type exists without an RSVP list (RSVP lists personal data; defer). **ASK.**
2. **Search.** Design wants full-text search over titles, ledes, body, glossary terms and citations, updating without reload. Proposed: server route with GROQ queries over **public projections only** (no Identity), debounced client component; add Pagefind only if GROQ search proves too weak (would need approval).
3. **Scheduled publishing.** Sanity's scheduling features are plan-dependent (**VERIFY**), and Vercel Hobby cron is limited to once a day. Proposed: a `publishAt` field plus a small cron route (secret-protected) that publishes due documents; a daily cron is acceptable if scheduling granularity of "date" (not "minute") is fine. **ASK** whether date-level scheduling is enough.
4. **Weekly newsletter digest** ("generated from the week's articles"). Proposed: generate a **Buttondown draft** only; a human reviews and sends.
5. **Redirects** (manual and automatic on slug change). Not in CLAUDE.md's content-type list but in admin doc. Proposed: a `redirect` type plus slug-history on documents.
6. **Fact-check checklist and Record stamp** (checked date, second reader, term count) are only described visually. Proposed fields in section 4.
7. **Platform logs.** Vercel records request IPs at platform level; we cannot fully stop that. Our "no IP/UA logging" promise can only apply to what our own code stores. Needs wording review by a legal adviser; I will not promise more than we control.
8. **Rate limiting needs shared state** (serverless). Proposed: Upstash Redis free tier, keys are salted hashes of IP with short TTL (new dependency, approval needed).
9. **Video** in the gallery (clips under 90 s): Sanity asset storage/bandwidth limits apply (**VERIFY**); likely link out to a host chosen by you, or defer video.
10. **Legal text:** Terms, Privacy, Cookie, Community Guidelines, Anonymity wording, Disclaimer default, consent wording, takedown process, Identity retention and "request to disclose" policy: placeholders only, all `NEEDS LEGAL REVIEW`.
11. **Vercel Hobby is for non-commercial use.** If the journal takes sponsorship or ads, a Pro plan may be required (**VERIFY**).
12. **Two-factor for every account** is required by the design. Sanity login is via Google/GitHub/email; 2FA is enforced by the identity provider, not by us. README must tell admins to enable it on their Google/GitHub accounts.

---

## 3. Folder structure

```
ergaomnes/
  CLAUDE.md                      (existing)
  PLAN.md
  design/                        (exported design system, read-only source of truth)
  .env.example                   (names only)
  next.config.ts  tsconfig.json  eslint.config.mjs  vitest.config.ts  playwright.config.ts
  sanity.config.ts  sanity.cli.ts
  scripts/
    build-tokens.ts              (tokens.json -> src/styles/tokens.generated.css)
    seed.ts                      (clearly fake sample records, Stage 3)
    backup.ts                    (dataset export, Stage 6)
  .github/workflows/ci.yml       (lint, types, tests, npm audit, secret scan)
  src/
    middleware.ts                (CSP profiles, security headers, noindex for /studio, preview)
    app/
      layout.tsx  globals.css
      (site)/                    (public, statically generated + on-demand revalidation)
        page.tsx                          Home
        writing/page.tsx                  Articles | Papers tabs (state in URL)
        writing/[slug]/page.tsx           Article
        papers/[slug]/page.tsx            Paper
        archive/page.tsx  section/[slug]/page.tsx  author/[slug]/page.tsx
        team/page.tsx  glossary/page.tsx  standards/page.tsx  events/page.tsx
        gallery/page.tsx
        write-for-us/page.tsx  pitch/status/[token]/page.tsx
        about/page.tsx  contact/page.tsx  newsletter/page.tsx
        search/page.tsx  not-found.tsx
        [slug]/page.tsx                   custom Page-builder pages (reserved slugs blocked)
        feed.xml/route.ts  sitemap.ts  robots.ts  og/[...]/route.tsx
      studio/[[...tool]]/page.tsx         embedded Studio
      preview/                            draft mode entry/exit (noindex)
      api/
        pitch/route.ts  contact/route.ts  newsletter/route.ts  correction/route.ts
        pitch-status/route.ts
        revalidate/route.ts               signed webhook only
        publish-due/route.ts              cron, secret required
        identity/[...]/route.ts           vault API (role check + audit)
        search/route.ts
    components/                           one folder per design component (CSS + TSX)
      Masthead  Footer  Tag  Button  Notice  ArticleCard  ArticlePage  Marginalia
      Citations  AuthorBio  PullQuote  TeamPage  WritingIndex  PaperPage
      WriteForUs  Gallery  ImageTreatment  SocialCard  Logo  Motion  ThemeToggle
      blocks/                             page-builder block renderers
    lib/
      sanity/ (client.ts, queries.ts, public-projections.ts, image.ts)
      text/ (site-text.ts: keyed lookup with built-in fallback)
      auth/ (roles.ts, guards.ts, studio-session.ts)
      identity/ (vault.ts, crypto.ts, audit.ts)         SERVER ONLY
      forms/ (schemas.ts zod, honeypot.ts, turnstile.ts, ratelimit.ts)
      email/ (resend.ts, buttondown.ts)
      portable-text/ (components.tsx, sanitize.ts)
      seo/ (jsonld.ts, metadata.ts, credit.ts)
      reserved-slugs.ts
    styles/ tokens.generated.css  base.css  motion.css
  sanity/
    schemaTypes/ (one file per type, objects/, blocks/)
    structure.ts (desk), actions.ts (publish guards), roles.md
    plugins/ identity-vault-tool/  asset-source-clean-upload/
  tests/
    unit/ (validation, role guards, credit mode, reserved slugs, projections)
    e2e/  (Playwright smoke per page)
    security/ (no-identity-leak check, headers check)
  docs/ SECURITY.md  RESTORE.md  (README.md, DEPLOY.md arrive in Stage 6)
```

Rules baked into the layout: only `lib/identity/*` and `app/api/identity/*` may import the vault client (enforced by an ESLint `no-restricted-imports` rule and a test); all public GROQ goes through `public-projections.ts`, which lists allowed fields explicitly (allow-list, never `...`).

---

## 4. Sanity schema (field list per type)

Conventions: every document has `status` (workflow), `slug` where public, `slugHistory[]` (for automatic redirects), `seo{title, description, shareImage}` where public. Every image field requires `alt`, plus `credit` and `licence` where noted. Strings the reader sees come from `siteText`, not from schema defaults.

**Workflow `status`** (article, paper): `draft | in-edit | fact-check | ready | scheduled | published`; plus `publishAt`, `publishedAt`, `updatedAt`. Revision history = Sanity's.

### article
`title`, `slug`, `label` (explainer | analysis | opinion | guide), `section`→section, `lede`, `body` (Portable Text: blocks, glossed-term mark referencing `glossaryTerm`, citation-ref mark referencing `citation`, pullQuote, image, table, allowlisted embed), `heroImage{image, alt, credit, licence, treatment (mono|halftone|red|mark)}`, `bylines[]{creditMode (real|pen|anonymous), person→person (absent when anonymous), role}`, `glossaryTerms[]`→glossaryTerm (derived/overridable), `citations[]`→citation, `notices[]`→notice, `disclosure` (text, or flag "nothing to disclose"), `related[]`→article (manual override; default computed), `featured` (bool), `commentsOpen` (default false), `checklist{sourcesChecked, quotesChecked, legalReview, factCheckedBy, factCheckedAt, secondReader}`, `correctionsLog[]{date, text, noticeRef}` (append-only, see corrections), `readingTime` (computed, read-only), status fields, `seo`, `slugHistory`, `ownerUserId` (Studio user id, for contributor scoping).

### paper
`title`, `slug`, `section`, `authors[]` (same byline object as article), `abstract`, `keywords[]`, `body` (PT), `statusTrail[]{step (submitted|under-review|revised|published), date, note}`, `versions[]{number, date, changeNote, pdf, bodyRef or snapshot}` (old versions never overwritten), `reviewers[]→review`, `pdf` (file, metadata-cleaned), `licence`, `doi`, `wordCount` (computed), `citations[]`, `notices[]`, workflow `status`, `checklist`, `seo`, `slugHistory`, `ownerUserId`.

### review
`paper`→paper, `reviewer` (**either** →person **or** displayName text; no Identity link), `status` (invited|in-review|submitted|declined), `comments` (PT, internal), `publishComments` (bool, requires author permission), `creditReviewer` (bool), dates.

### person (public profile only)
`displayName`, `kind` (real | pen), `slug`, `role`, `tier` (core | editor | adviser | contributor | member), `photo{image, alt, treatment}` (optional), `bio` (max 3 sentences, validated), `links[]`, `section`→section, `consent{photo, name, bio, date}`, `active`, `defaultCreditMode`, `sortOrder`. **No** real name, email, phone, student id, university or notes. Validation blocks any field that looks like an email or phone number.

### identity (NOT in Sanity: lives in the vault; fields listed here for completeness)
`id`, `personId` or `pitchId` (opaque link), `realName`, `email`, `phone` (optional), `encryptedContact` (optional), `verificationNotes`, `statusTokenHash`, `consentRecords`, `retentionUntil`, `createdAt`, `updatedAt`. Encrypted at application layer (AES-GCM, key in env). Every read/write writes `identity_audit(who, action, recordId, at)`.

### glossaryTerm
`term`, `slug`, `definition` (max 30 words, validated), `source`, `reviewedBy`→person, `reviewedAt`.

### citation
`type` (court | statute | treaty | resolution | report | article | interview | other), `source`, `pinpoint`, `url`, `archivedUrl`, `accessDate`, `notAvailableOnline` (bool; required if no url and no archivedUrl). Numbering is computed per piece, never stored.

### notice
`kind` (correction | editors-note | disclosure | disclaimer), `date`, `text` (PT, short), `target`→article|paper, `showAtTop` (bool), `createdBy`. Corrections are create-only: schema + server guard prevent editing or deleting a published correction.

### pitch (editor-visible; no identity)
`pitchId` (opaque), `creditMode`, `penName`, `track` (first-piece | regular | paper), `section`, `workingTitle`, `pitchText` (max ~100 words, enforced), `rightsConfirmed` (bool), `status` (see B5), `assignedEditor` (Studio user ref), `mentor`→person, `draftDue`, `receivedAt`, `lastReplyAt`, `internalNotes`, `creditChangedAt`. Identity lives in the vault.

### wantedTopic
`title`, `section`, `length`, `deadline`, `claimedByPitchId`, `claimExpiresAt`, `active`.

### galleryItem
`file` (image/video link), `form` (photography | poster | zine | illustration | video | document), `treatment`, `title`, `credit` (or "Anonymous, at their request"), `place`, `date`, `caption` (2-3 factual sentences), `alt` (required), `licence`, `licenceLimits`, `consent{identifiableConfirmed, facesBlurred, minorsGuardianConsentDocumented, atRiskReviewed}`, `verificationNote` (required to publish), `metadataStripped` (set by the upload pipeline, read-only), `status` (submitted | checklist-confirmed | editor-review | caption-written | treatment-applied | scheduled | published), `reviewedBy`, `secondReader` (two different users required), `relatedArticles[]`, `takedownHold` (bool, hides immediately).

### correctionRequest
`targetType`, `target`→article|paper, `details`, `senderContact` (stored in the vault, optional), `status` (received | checking | corrected | declined), `resolution`, `resolvedNotice`→notice, dates.

### event
`title`, `slug`, `date`, `place` or `link`, `description`, `featured`. (No RSVP list at launch.)

### section
`name`, `slug`, `description`, `order`.

### tickerItem
`text`, `link`, `expiresAt`, `source` (manual | auto-from-citation), `order`.

### page (page builder)
`title`, `slug` (validated against reserved list), `status` (draft | in-review | scheduled | published), `themeOverride` (none | concrete | night), `lastUpdatedDate` (shown on legal pages), `seo`, `blocks[]` of: hero, richText, image, pullQuote, notice, columns (two), buttonRow, callToAction, faq, articleList (query: section/label/count/manual), teamList, galleryStrip, newsletter, table, embed (allowlisted hosts only), divider. `slugHistory`.

### siteText
`key` (unique, dotted, e.g. `form.pitch.error.email`), `value` (plain string, no HTML), `description`, `group`. Code holds a typed fallback map for every key; a test fails if a key is used in code but missing from the fallback, and a lint rule flags hard-coded user-facing strings. A text rule check forbids the word "volunteer(s)" for contributors.

### settings (singleton)
`siteName`, `tagline`, `logo variants`, `socialLinks[]`, `contactEmail` and `editorEmail` (public mailboxes only), `footer{text, links}`, `announcementBanner{text, link, active}`, `defaultTheme`, `seoDefaults{title, description, shareImage}`, `navigation{header[], footer[]}` (items: label, target = page | section | external, nested children), `homepage{leadStory, featuredArticles[], sections[] order, newsletterBlock}`, `newsletterCopy`, `writeForUs{tracks[], steps[], perks[], encryptedContactText, responseTimeDays, claimDays}`, `analytics{enabled:false, provider, domain}`, `commentsEnabled:false`.

### redirect
`from`, `to`, `permanent`, `createdAutomatically`.

---

## 5. Roles and permission matrix

Enforcement layers: (1) Sanity roles/tokens as far as the plan allows; (2) our own server routes and webhooks, which re-check the caller's role from a verified Studio session; (3) Studio UI hiding as convenience only. Authorisation always happens in layer 1 or 2.

R = read, C = create, E = edit, P = publish, S = sign-off. "own" = documents where `ownerUserId` is the caller. `-` = no access.

| Resource | Admin | Editor-in-Chief | Editor | Fact-checker | Contributor |
|---|---|---|---|---|---|
| Article / Paper | R C E P | R C E P | R C E (no publish) | R, E checklist only, S fact-check | R C E own drafts, no publish |
| Move to Ready / Scheduled / Published | yes | yes | to Ready only | to Ready from Fact-check only | no |
| Review (papers) | all | all | all | R | - |
| Person (public profile) | all | all | all | R | edit own bio/display name |
| **Identity (vault)** | R E (audited) | R E (audited) | **-** | **-** | **-** |
| Glossary / Citation / Notice | all | all | all | R, C citation/glossary suggestions | R |
| Correction notice (create) | yes | yes | yes | yes | no |
| Correction notice (edit/delete after publish) | no (append-only) | no | no | no | no |
| Pitch (no identity) | all | all | R E status/notes | R | own pitch status only via private link |
| "Reply to writer" action | yes | yes | yes | - | - |
| Wanted topic | all | all | all | R | R |
| Gallery item | all | all | C E, editor review | R, S verification | - |
| Event, Section, Ticker item | all | all | C E | R | - |
| Page (page builder) | all | all | C E, no publish | - | - |
| Site text | all | all | E | - | - |
| Settings, navigation, homepage | all | all | R | - | - |
| Redirects | all | all | R | - | - |
| Users and roles | all | - | - | - | - |
| Dashboard | full | full | full minus identity-linked counts | checklist queue | own drafts |
| Design tokens | read-only for everyone (code) | | | | |

Open points: whether Editors may publish (B4), and how Contributor scoping is enforced (A3).

---

## 6. How the restricted Identity type is isolated

Design: **defence in depth, with the real names never in the content store.**

1. **Separate store.** Identity lives in a private Postgres (recommended: Neon free tier) reachable only from server routes. It is not a Sanity type, so no GROQ query, Sanity token, Studio user, webhook payload, dataset export or Sanity CDN can ever contain it. (If you prefer to stay Sanity-only, isolation depends on paid plan features; see A1.)
2. **Encryption.** Real name, email, phone and notes are encrypted with AES-GCM at the application layer; the key is in an environment variable, never in the database or repository. Emails needed for lookups use a keyed hash.
3. **Access path.** One module (`lib/identity/vault.ts`) is the only code that touches the vault. It requires a verified Studio session and checks the role is Admin or Editor-in-Chief on **every** call. An ESLint `no-restricted-imports` rule and a unit test fail the build if anything else imports it.
4. **Audit.** Every read, write and export inserts a row (who, action, record id, timestamp). Rows store no identity data. Admin/EIC can view the audit log. This meets the "log who opens an Identity record" requirement for real, which Sanity alone could not.
5. **Public data shape.** Public pages, feeds, OG images, JSON-LD and the search route use **allow-list projections** only (`public-projections.ts`). A bylines helper (`seo/credit.ts`) resolves credit mode: anonymous returns "Anonymous contributor" with no link or bio, pen/real returns the public Person. Nothing resolves a vault id.
6. **Pitches and tokens.** Pitch name/email go straight from the form route to the vault, never into Sanity or logs. The status link carries a random 256-bit token; only its hash is stored; the page is `noindex`, `Referrer-Policy: no-referrer`, rate limited.
7. **Uploads.** Image/PDF metadata is stripped; names with a real author's name in metadata are rejected (A5). File names are generated random ids, never user filenames.
8. **Logging.** The pitch, contact, correction and status routes log only an event type and a coarse status. No body, IP, user agent or email. Rate-limit keys are salted hashes with a short expiry. Platform-level (Vercel) logs are outside our control (gap C7) and are disclosed in `SECURITY.md`.
9. **Automated check (Stage 5).** A test seeds a sentinel string into the vault, builds the site, then crawls every public page, API response, RSS/Atom, sitemap, search response and OG image route and fails if the sentinel or any Identity field appears. A second test fails if any public GROQ query uses an unprojected spread.
10. **Retention and disclosure.** `retentionUntil` and a delete job exist, but the retention period and the "request to disclose" policy are placeholders: `NEEDS LEGAL REVIEW`. The site will never promise absolute secrecy; it uses the authors.md wording ("held by a small number of named people and protected as far as the law allows"), reviewed by a legal adviser before launch.

---

## 7. Cost of every service (estimates; **VERIFY** all before committing)

| Service | Used for | Free tier I expect | When it costs money | Needs approval? |
|---|---|---|---|---|
| Vercel | Hosting, cron, preview deploys | Hobby: free, but for non-commercial use only | Pro about $20/user/month if the site becomes commercial or needs more limits | Listed in stack |
| Sanity | CMS, Studio, assets | Free plan (limited seats, datasets, API/asset quotas) | Growth plan about $15/seat/month if you need custom roles, extra datasets, scheduling/releases | Listed; plan choice is a decision |
| Buttondown | Newsletter, double opt-in | Free up to a small subscriber count (about 100) | Paid tier from about $9/month as the list grows | Listed |
| Resend | Transactional email (pitch ack, contact, replies) | Free tier (about 3,000 emails/month, 100/day) | About $20/month above that | Listed |
| Cloudflare Turnstile | Bot challenge | Free | none expected | Listed |
| Neon Postgres (vault) | Identity vault + audit log | Free tier | Paid if storage/compute grow; unlikely at this scale | **Not listed: needs approval** |
| Upstash Redis | Rate limiting | Free tier | Paid only at high volume | **Not listed: needs approval** |
| GitHub | Repo, Actions (CI, backups) | Free | none expected | Not listed but standard; approval requested |
| Domain ErgaOmnes.in | Domain | none | Registry fee, a few $ per year (you buy it) | You buy |
| Analytics | Optional, off by default | Self-hosted or free plan of a cookieless tool | Decision deferred to Stage 6 | Decision later |
| Error monitoring / uptime | Optional | Free tiers exist | Decision deferred; must not capture personal data | Decision later |

Expected launch cost if free tiers suffice and you stay non-commercial: domain only. Likely first paid line: Sanity Growth (for roles and scheduling) and then Buttondown as the list grows.

New npm dependencies I expect to propose (each needs your OK): `next`, `react`, `sanity`, `next-sanity`, `@sanity/image-url`, `@portabletext/react`, `zod`, `vitest`, `@playwright/test`, `sharp`, `pdf-lib`, `exifr`, `isomorphic-dompurify` (or equivalent vetted sanitizer for the single embed case), `@upstash/ratelimit` + `@upstash/redis`, `@neondatabase/serverless`, `resend`. Everything else stays plain.

---

## 8. Decisions I need from you before Stage 2

1. **Identity vault outside Sanity** (Neon + Upstash) vs a paid Sanity plan feature? (A1, A8)
2. **Contributor scoping**: accept the draft-dataset/promotion approach, or pay for custom roles? (A3)
3. **Credit mode per byline** (not per Person)? (A4)
4. **Gallery**: no file uploads on the public site; "send us your work" is a text form only? (A7)
5. **CSP/frame exception** for `/preview` only? (A6)
6. **Editors**: may they publish, or only the Editor-in-Chief and Admin? (B4)
7. **Defer** member accounts, comments, debates and event RSVPs? (C1)
8. **Scheduling** at date granularity via daily cron acceptable? (C3)
9. Rename the design folder to `/design`; add an `h4` token; keep 16-step wipe? (B1, B7, B8)
10. Are you non-commercial (Vercel Hobby OK) and do you accept the dependency list above?

---

Review note: this plan covers anonymity, personal data and consent handling. A qualified legal adviser should review those parts, together with the costs and plan limits, before any of it is relied on. All **VERIFY** items are unconfirmed.

---

## 9. Decisions recorded (owner answers)

Status: all 10 decisions answered; the plan is updated as follows.

| # | Decision | Effect |
|---|---|---|
| 1 | Identity in a separate vault (Neon Postgres + Upstash) | Section 6 design is final. Identity is not a Sanity type. |
| 2 | Contributors work in a drafts dataset; an Editor promotes via a server check | No custom Sanity roles needed. |
| 3 | Credit mode lives on each byline | Person has no "anonymous" state; anonymous bylines hold no Person reference. |
| 4 | Only Editor-in-Chief and Admin publish | Editors can move a piece to Ready. Matrix in section 5 stands. |
| 5 | No public file uploads in the Gallery | "Send us your work" is a text form handled like a pitch. |
| 6 | `/preview` may be framed by the Studio | Only exception to `frame-ancestors 'none'`. |
| 7 | Member accounts, comments, debates, RSVPs deferred | Not built before launch. `commentsOpen` and `commentsEnabled` stay false. |
| 8 | Daily date-level scheduled publishing | Cron route; no exact-minute publishing. |
| 9 | Rename design folder to `/design`; add `h4` token (20px/24px display); keep 16-step wipe | Done in Stage 2. |
| 10 | Non-commercial (Vercel Hobby), dependency list approved | Includes Neon, Upstash, GitHub Actions and the npm packages in section 7. Revisit if the site takes sponsorship or ads. |

Still **VERIFY** before Stage 2 setup: current free-tier limits and prices (Sanity, Vercel, Neon, Upstash, Buttondown, Resend), and whether Sanity's plan allows a second (drafts) dataset.
