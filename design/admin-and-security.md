# Admin panel and security requirements

The team runs the whole site from one admin panel. Nobody should need a developer to change a word, add a page or publish a piece. These are requirements for whoever builds the site; the website itself is not part of this design system.

## Admin panel: control everything

**One panel.** A single admin area at `/studio` (the CMS studio, embedded in the site). Team-only login, not indexed by search engines, linked from nowhere public.

**Everything is editable.**

| Area | What the team can change |
| --- | --- |
| Site settings | Site name, tagline, logos, social links, contact and editor emails, footer text, default SEO and share image, announcement banner, default theme |
| Navigation | Header and footer menus: add, remove, rename, reorder, nest; each item links to a page, a section or an external URL |
| Site text | Every label and message in the interface: button text, form labels, placeholders, error messages, empty states, tab names, filter names, tooltips. Stored as keyed text records with a built-in fallback so a missing entry never breaks a page |
| Pages | Every page's copy, images, order of sections, SEO title and description, and status |
| Content | Articles, papers, people, glossary terms, citations, notices, sections, gallery items, events, wanted topics, ticker items |
| Inboxes | Pitches, correction requests and newsletter subscribers, with status, notes and export |
| Redirects | Manual redirects, plus an automatic redirect whenever a slug changes |
| Media | Images and files with required alt text, credit and licence fields |

**Pages and the page builder.**

- Built-in pages (Home, Writing, Gallery, Team, Write For Us, Standards, Glossary, Events, Contact) keep the layouts defined in this design system, but all their text, images, featured items and section order come from the admin.
- **New pages can be created at any time**: a Page record with title, slug, SEO fields, status and an ordered list of blocks. Typical uses: Terms and Conditions, Privacy Policy, Cookie Policy, Community Guidelines, Accessibility Statement, About, Press, a campaign landing page.
- Available blocks: Hero, Rich text, Image, Quote, Notice, Columns, Button row, Call to action, FAQ, List of articles or papers, Team list, Gallery strip, Newsletter form, Divider, and an allowlisted video embed. Every block is built from the design system's components and tokens, so a new page cannot look off-brand.
- A published page appears at `/<slug>`. Reserved slugs (such as `studio`, `api`, `writing`, `gallery`, `team`) are blocked. Pages can be added to the header or footer menus from Navigation without code.
- Legal pages show a "last updated" date set by the editor, and keep their previous versions.

**Workflow.** Draft, In review, Scheduled, Published. Scheduled publishing, live preview of drafts, full version history with the person and time of each change, and one-click restore. Papers and gallery items also carry their own status fields as described in their components.

**Roles.**

| Role | Can do |
| --- | --- |
| Admin | Everything, including settings, navigation, roles and redirects |
| Editor | All content and pages; cannot change settings or roles |
| Fact-checker | Sign off the checklist on articles and papers |
| Contributor | Create and edit only their own drafts; cannot publish |

Check what the chosen CMS plan supports for custom roles. If it does not support all of them, keep admin accounts to two or three trusted people and enforce the rest with workflow fields, and tell the team.

**Dashboard.** On login: pitches waiting longer than 4 days, pieces scheduled this week, drafts awaiting review, correction requests, and pages changed recently.

## Security

**Accounts.**
- Admin logins use an identity provider with two-factor authentication required. At least two admin accounts exist so access survives a handover. No shared logins.
- Tokens and keys follow least privilege: the public site uses a read-only token; write tokens exist only on the server.

**Secrets.** All secrets in environment variables, never in the repository or the browser bundle. Provide a `.env.example` with names only. Separate development and production values. Document how to rotate each secret.

**Headers and transport.** HTTPS only with HSTS. Send a strict Content-Security-Policy (no inline scripts without a nonce), `X-Content-Type-Options: nosniff`, a restrictive `Referrer-Policy` and `Permissions-Policy`, and `frame-ancestors 'none'` except where the CMS preview needs framing. Cookies are `Secure`, `HttpOnly` and `SameSite`.

**Forms and APIs.** Validate every input on the server with a schema, enforce length limits, rate-limit by IP, add a honeypot field and a bot challenge, check the request origin, and return generic errors. No public file uploads. Escape all output.

**Content rendering.** Rich text is stored as structured data, never raw HTML. Embeds are allowlisted. External links use `rel="noopener noreferrer"`. Draft content is never reachable without a preview token and is never indexed.

**Webhooks and revalidation.** Verify a shared secret or signature on every webhook, make handlers idempotent, and log failures.

**Images and files.** Check file type and size on upload. Strip location and device data (EXIF) from all gallery images. Require alt text before publishing.

**Newsletter and personal data.** Double opt-in, an unsubscribe link in every email, a stored consent timestamp, and a documented way to delete a person on request. Collect only what a feature needs. Analytics are cookieless where possible, and a cookie banner appears only if non-essential cookies are used. Keep logs free of personal data. The privacy notice is an editable page.

**Dependencies.** Commit the lockfile, avoid unnecessary packages, run an audit in CI and review updates regularly.

**Resilience.** Scheduled export of all content to private storage, a tested restore, uptime monitoring, and error tracking that does not capture personal data.

**Verification.** Run a security checklist in CI (headers, forms, auth, secrets scan). Before launch, have an independent qualified person review authentication, permissions, forms, headers, backups and the privacy notice.

## Anonymity and identity protection

- **Separate records.** The public Person record (display or pen name, bio, credit mode) is separate from a restricted Identity record (real name, contact details, verification notes). The restricted record is a different content type that the public API, search index, feeds and page templates cannot read.
- **Access.** Only the Admin role and the Editor-in-Chief can open Identity records. Editors, fact-checkers and contributors see the pen name or "Anonymous contributor" only.
- **Credit mode.** Each article, paper and gallery item shows its author through the public Person record, or "Anonymous contributor". Changing the mode before publication takes effect immediately; after publication the team re-checks caches, search and feeds.
- **No leaks.** Public pages, feeds, structured data, Open Graph images, file names, image and PDF metadata, and RSS never include the real name. Strip document and image metadata on upload. Reject uploads whose metadata contains a different name.
- **Minimal logging.** On the pitch form, the member sign-in and the anonymous-credit flows, do not store IP addresses or user agents beyond what rate limiting needs, and never log form contents.
- **Secure contact.** Provide an optional encrypted way to reach the editors, shown on the Write For Us page, and editable in the admin panel.
- **Members.** A display name is optional and separate from the sign-in email. Members can delete their account and data on request.
- **Retention.** Keep an Identity record only as long as needed for editorial and legal responsibility, as decided with a legal adviser, and delete it on schedule.
- **Requests to disclose.** Record the policy for what happens if someone asks the outlet to reveal an identity, decided in advance with a legal adviser.
- **Audit.** Record who opened or changed an Identity record and when, where the CMS allows it.
