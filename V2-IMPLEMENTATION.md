# Erga Omnes V2

The application remains a Next.js App Router site with one Sanity Studio and dataset. The existing published queries, consent-filtered bylines, article and paper templates, encrypted identity vault, pitch tracker, editorial stages and Buttondown list provide the foundation for the rework.

## Studio workflow

1. Create an Article, Paper or Creative work in the same Studio. Set its principal author, or leave that field empty to follow the first existing byline. The automatic branch updates with the author. An administrator may set a branch override, including for a founder-authored Publication or a collaboration.
2. Set a primary medium independently of the content format and discipline. Medium records control the label, description, display order, visibility and whether the Originals archive exposes a section for that medium.
3. Add public creative credits only with the credited person's consent. The public projection suppresses named creative credit when the same person has an anonymous byline on the work. For film and sound, upload a release-ready export through the media field, add WebVTT for video, and supply a transcript as appropriate. Interactive work opens an editor-approved HTTPS destination.
4. Create a Collection using references to existing works. Set its premise, identifier, cover, credits, release date and status. The hero palette, headline treatment, section order and grouping use constrained options. The public page resolves references through the published work inventory. The dataset contains no V2 launch Collection from this rework.
5. Open Settings to set the homepage feature, pin branch and Collection features, or add, hide or rearrange sections. Edit the headings, introductions and subscription and contribution copy in Site text. Settings also manages primary and secondary navigation and the footer link groups. Existing single-list footer links remain usable. To list a real editorial appointment, give the profile consent, a role and a team tier, then enable its confirmed Publications appointment.
6. Open the Publishing views menu to filter the same records by branch or stage. Admins and the Editor-in-Chief can use **Preview saved draft** for articles, papers, creative works, Collections and the homepage. The preview uses the user's own Sanity permissions and a five-minute cookie. Schedule status is available in Studio. Publishing scheduled records still requires the existing manual step.
7. Manage contributions in Pitches. New pitches always enter Publications and store the pitch, sample link and preferred licence in a private Sanity draft. The name and email go in the encrypted vault. Applicants track status with the existing private link. Staff advance statuses in Studio. Use the existing article and paper Notices and corrections workflow for public corrections, with change category, version and responsible editor where applicable.

### Branch migration

Set `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` and `NEXT_PUBLIC_FOUNDER_AUTHOR_ID`. The last must be the stable published `person` document ID for Aryamann Reet, not the person's name, slug or a draft ID. Confirm that existing founder-authored records point to this ID in the principal-author field or first byline. Where a record has more than one author, confirm the intended principal author or record an override.

```sh
bun scripts/migrate-branches.ts
bun scripts/migrate-branches.ts --apply
bun scripts/migrate-branches.ts
```

The first command reports document IDs, modes and effective branches. It accepts a read-capable `SANITY_READ_TOKEN` or the existing write token. After reviewing the output and taking a backup, use `SANITY_WRITE_TOKEN` for the second command. Writes patch existing IDs with revision guards. A failed revision guard stops the run, and rerunning reports remaining records. Existing overrides are preserved. Legacy explicit branch fields become overrides where no override exists. Automatic branches continue to derive from the current author.

The local, read-only fixture run used the synthetic ID `sample-p-sam` and `--fixture seed/sample.ndjson`. It inspected seven records and reported one automatically classified Original and six Publications. The fixture mode disallows apply. The production dry run is pending access to the project, dataset, read token and verified founder ID.

### Production contribution and preview configuration

- Configure `SANITY_WRITE_TOKEN` with permission to persist pitch drafts and claim wanted-topic records. Verify that unauthorised roles and the public API cannot read pitch drafts. Keep the existing Pitch publishing prohibition and verify it at the dataset permission layer.
- Apply [the vault schema](scripts/vault-schema.sql) to the configured Neon database. Set `DATABASE_URL` and a valid 32-byte base64 `VAULT_ENCRYPTION_KEY`. Preserve the existing key for existing records. A missing or malformed key keeps the form unavailable.
- Configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_SALT`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The production API fails closed if the rate limiter or challenge is unavailable. Configure the actual serving hostname in Turnstile. Configure Resend and the staff inbox if acknowledgements and internal notices are wanted.
- Configure `SANITY_PREVIEW_KEY` as a separate random 32-byte base64 value for staff draft previews. The public client continues to use Sanity's published perspective with no credentials. Sanity's CDN treats uploaded media as public assets, so upload only clear-for-release exports and keep confidential drafts and source files off the public CDN.
- Verify custom role permissions in the Sanity project before opening external Studio access. Studio controls guide editors, while the Sanity API must deny contributor access to Originals and protect published documents from mutation. Use dataset grants constrained to owned Publications drafts and current draft status, with no contributor grant to publish, alter branch overrides or write to creative, Collection, medium or settings records. If the project cannot provision and verify those grants, keep external contributors on the pitch and tracker flow. The application has no independent contributor-account store or manuscript upload service. Work-sample submission uses an HTTPS link, and editorial correspondence still uses the existing process.
- Configure `BUTTONDOWN_API_KEY` against the existing list. In Buttondown, create tags named **Originals** and **Publications**, mark them subscriber-editable and enable Portal. Send category mail to subscribers with the corresponding tag. Existing subscribers keep their current consent and tags. An existing address must use Buttondown's authenticated portal to change preferences. The V2 form does not merge tags into existing records. [Buttondown tags](https://docs.buttondown.com/tags) · [Buttondown Portal](https://docs.buttondown.com/portal)

## Institutional record and internal review log

The repository contained source text for ten documents, including three sub-instruments. Five main register entries had no standalone source text. The new drafts rely on the Founding Manifesto, Charter, About copy and linked policy texts. Earlier text remains available in Git. The public numbers, draft and adopted states use the same central register across the About page, compendium and individual documents.

| Reference | Instrument | Status and outstanding issue |
| --- | --- | --- |
| EO–001 | Institutional Identity | 1.0. Adopted by the Office of the Founder, effective 10 December 2026. |
| EO–002 | Founding Manifesto | 1.0. Existing adoption retained. Original adoption date is absent from the sources. |
| EO–003 | Institutional Charter | 0.2. Pending. Confirm actual appointments, delegations, succession and conflict-handling arrangements. |
| EO–004 | Editorial Code | 0.2. Pending. Confirm review responsibilities, author responses and escalation capacity. |
| EO–005 | Publication Procedures | 0.2. Pending. Confirm review, manuscript exchange, decision and reconsideration steps can be staffed. |
| EO–006 | Collections Framework | 1.0. Adopted by the Office of the Founder, effective 10 December 2026. |
| EO–007 | Research and Publication Ethics | 0.1. Pending. Confirm reviewer capacity and the handling of sensitive research and allegations. |
| EO–008 | Copyright and Contributor Rights | 0.2. Pending legal review. Verify rights for third-party material, compilations, adaptations and withdrawal. |
| EO–008–A | Contributor Agreement | 0.2 draft. Complete the parties, grant, territories, scope, and applicable legal terms before use. A pitch consent no longer purports to grant publication rights. |
| EO–009 | Anonymity and Confidentiality | 0.1. Pending legal review. Establish access, disclosure, incident, metadata and retention procedures. |
| EO–010 | Privacy and Terms Framework | 0.1. Pending legal review. Establish the publisher's legal particulars, approved Terms of Use and dates for each instrument. |
| EO–010–A | Privacy Policy | 0.1 draft. Confirm controller details, processors, retention periods, request handling and applicable jurisdiction. |
| EO–010–C | Legal Complaints and Grievance Procedure | 0.1. Pending legal review. Confirm intake contact, authorities, workable deadlines and escalation. |
| EO–011 | Appointments and Recognition | 0.1. Pending. Confirm the actual roles, appointment records and access-revocation owner. |
| EO–012 | Recruitment and Outreach | 0.1. Pending. Confirm who runs outreach, handles applicant information and records decisions. |

On 10 December 2026, V2 revised the Charter, Editorial Code, Publication Procedures, Copyright Policy and Contributor Agreement from 0.1 to 0.2 to reconcile branch authority, Collection approval and contributor permission. Marking a document as a public draft makes its content available for examination. Adoption and effective dates appear only where recorded. The public form, defaults and seeds omit internal markers. Existing editable Site text also strips bracketed review labels at render time. Audit any authored legal page content in the live dataset before release.

## Custom domain cutover

1. In Vercel project `ergaomnesactual`, open **Settings → Domains**, add `ergaomnes.aryamannreet.in`, and copy the exact **CNAME** target Vercel displays. As of 10 December 2026, `ergaomnesactual.vercel.app` is the only attached and verified domain. If Vercel requests a verification TXT record, copy its exact name and value.
2. In Cloudflare, open the `aryamannreet.in` zone and go to **DNS → Records → Add record**. Choose **CNAME**, enter `ergaomnes` as the name and paste the Vercel target. Start with **DNS only** for Vercel verification. Create the TXT challenge only if Vercel requests one. The lookup on 10 December 2026 returned `arya.ns.cloudflare.com` and `sam.ns.cloudflare.com`, and the new hostname did not resolve. Verify the record and HTTPS certificate in Vercel before switching the canonical URL.
3. Set production `NEXT_PUBLIC_SITE_URL=https://ergaomnes.aryamannreet.in` and redeploy. Add the HTTPS origin in the Sanity project with credentials allowed and include the hostname in Turnstile. Point the signed Sanity webhook to the new `/api/revalidate` URL, including document changes for `creativeWork`, `collection`, `medium`, `settings` and existing public types. Check Studio login, contribution status links, canonical metadata, sitemap and RSS on the new host.
4. After verifying the custom host and the site's public flow, use Vercel's domain settings to permanently redirect any legacy public aliases where supported. Keep previews protected or excluded from indexing. Article URLs under `/writing/[slug]` and paper URLs under `/papers/[slug]` stay valid. The old top-level Writing, Gallery, Team, Write for us and Magazine routes redirect.

[Vercel custom domain setup](https://vercel.com/docs/domains/set-up-custom-domain) · [Cloudflare DNS records](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/) · [Vercel domain redirects](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting)

## Design and file map

- `sanity/schemaTypes`, `sanity/structure.ts`, `sanity/actions.ts` and `sanity/plugins` extend the existing Studio without changing document IDs or using a second CMS.
- `src/lib/content` contains the shared classification rules, explicit query projections, typed rendering data and public search index. `scripts/migrate-branches.ts` applies the same classification to existing records.
- `src/app/(site)` contains the new routes and retained reading URLs. `src/components/Branch`, `src/components/Home` and `src/components/WritingIndex` provide the layouts, using the existing reading, media and editorial components.
- `src/components/Footer/Footer.tsx` extends the global footer with grouped links, founder credit and editable wording. `src/components/forms/fields.tsx` allows URL inputs in the existing field component. The contribution hero uses the existing heading token at mobile widths. Home and directory styles use scoped CSS modules and the supplied typography, line, spacing and palette roles.
- The design references still describe the original journal architecture and tagline. V2 adopts the requested information architecture and copy while carrying forward the visual rules. `design/`, the source tokens, global styles, both theme definitions and theme-switching code retain their existing design.
- `src/content/institution`, `src/lib/institution/registry.ts`, `src/content/about.ts` and `src/lib/text` hold the reconciled institutional and public wording.

## Reserved for the Originals design project

The dedicated Originals visual direction, medium landing compositions, exhibition or gallery sequencing, and authored interactive experiences remain a separate design project. V2 provides routing, editable medium records, an archive, work templates, credits and release controls.

## Local verification

- The production build compiled and prerendered the site. Type checking and lint passed. The final unit run passed all 233 tests, including the multimedia controls and newsletter opt-in checks.
- The 60 Playwright checks passed in Edge. They covered redirects through the legacy entry points, layout, theme switching, visible keyboard focus, the sitemap, RSS discovery, branch search, preview access denial and a creative contribution persisted to the local store and opened through its tracker.
- The runtime identity check passed against 78 public URLs, their React Server Component responses, nine API routes and the private status page. Test identities and email addresses remained local. No real subscriber email was sent.
- All 21 named GROQ queries parsed with test parameters. A local query evaluation verified founder classification, explicit override, published-only creative results and both anonymous credit paths.
- The baseline and revised pages were captured in Concrete and Night at 1440, 768 and 375 pixels. The checked URLs returned 200, had one main heading and fit their viewports. Visual inspection compared the homepage, shared masthead, Publications listing, contribution form, article, paper and institutional layouts. The revised contribution heading fits on one line at 375 pixels in both themes. The existing typefaces, tokens and theme implementation are the same.
- Live verification remains for Sanity dataset role enforcement, administrator review of incoming records, authorised draft rendering, production persistence and Buttondown signup and preference management. Test those with a disposable contribution, staff accounts and an authorised test mailbox before the cutover.

## Changed files

```text
M .env.example
M DEPLOY.md
M next.config.ts
M README.md
M sanity/actions.ts
A sanity/plugins/preview-action.tsx
A sanity/plugins/release-media.tsx
M sanity/schemaTypes/article.ts
A sanity/schemaTypes/branch.tsx
M sanity/schemaTypes/community.ts
M sanity/schemaTypes/editorial.ts
M sanity/schemaTypes/index.ts
M sanity/schemaTypes/paper.ts
M sanity/schemaTypes/person.ts
M sanity/schemaTypes/settings.ts
A sanity/schemaTypes/works.ts
M sanity/structure.ts
A scripts/migrate-branches.ts
M scripts/vault-schema.sql
M seed/sample.ndjson
M src/app/(site)/author/[slug]/page.tsx
A src/app/(site)/collections/[slug]/page.tsx
A src/app/(site)/collections/page.tsx
A src/app/(site)/error.tsx
M src/app/(site)/feed.xml/route.ts
D src/app/(site)/gallery/page.tsx
M src/app/(site)/layout.tsx
M src/app/(site)/newsletter/page.tsx
A src/app/(site)/not-found.tsx
A src/app/(site)/originals/[medium]/page.tsx
A src/app/(site)/originals/archive/page.tsx
A src/app/(site)/originals/page.tsx
M src/app/(site)/page.module.css
M src/app/(site)/page.tsx
M src/app/(site)/pitch/status/[token]/page.tsx
A src/app/(site)/preview/page.tsx
A src/app/(site)/publications/articles/page.tsx
A src/app/(site)/publications/authors/page.tsx
A src/app/(site)/publications/contribute/page.tsx
A src/app/(site)/publications/creative/gallery/page.tsx
A src/app/(site)/publications/creative/page.tsx
A src/app/(site)/publications/page.tsx
A src/app/(site)/publications/papers/page.tsx
A src/app/(site)/publications/team/page.tsx
A src/app/(site)/search/loading.tsx
A src/app/(site)/search/page.tsx
D src/app/(site)/team/page.tsx
A src/app/(site)/works/[slug]/page.tsx
D src/app/(site)/write-for-us/page.tsx
D src/app/(site)/writing/page.tsx
M src/app/api/newsletter/route.ts
M src/app/api/pitch/route.ts
A src/app/api/preview/route.ts
M src/app/sitemap.ts
M src/components/About/AboutPage.tsx
M src/components/ArticlePage/ArticlePage.tsx
A src/components/Branch/CollectionView.tsx
A src/components/Branch/Directory.module.css
A src/components/Branch/Directory.tsx
A src/components/Branch/WorkView.tsx
M src/components/Footer/Footer.tsx
M src/components/forms/fields.tsx
M src/components/Home/HomeAbout.tsx
A src/components/Home/HomeView.tsx
M src/components/NewsletterBlock/NewsletterBlock.tsx
M src/components/NewsletterBlock/NewsletterForm.tsx
M src/components/PaperPage/PaperPage.tsx
M src/components/WriteForUs/labels.ts
M src/components/WriteForUs/PitchForm.tsx
M src/components/WriteForUs/WriteForUs.module.css
M src/components/WriteForUs/WriteForUsPage.tsx
A src/components/WritingIndex/PublicationsIndex.tsx
M src/components/WritingIndex/WritingIndex.tsx
M src/content/about.ts
M src/content/institution/agreement.json
M src/content/institution/charter.json
M src/content/institution/copyright.json
M src/content/institution/editorial-code.json
A src/content/institution/frameworks.ts
M src/content/institution/publication.json
M src/lib/auth/roles.ts
A src/lib/content/branch.ts
M src/lib/content/fixtures.ts
A src/lib/content/formats.ts
A src/lib/content/home-sections.ts
M src/lib/content/queries.ts
M src/lib/content/repo.ts
M src/lib/content/sample.ts
M src/lib/content/source.ts
M src/lib/content/types.ts
A src/lib/content/works.ts
M src/lib/email/buttondown.ts
M src/lib/forms/http.ts
M src/lib/forms/schemas.ts
M src/lib/identity/available.ts
M src/lib/identity/crypto.ts
M src/lib/institution/registry.ts
M src/lib/pitch/store.ts
M src/lib/pitch/types.ts
M src/lib/reserved-slugs.ts
A src/lib/sanity/preview.ts
M src/lib/security/csp.ts
A src/lib/security/envelope.ts
M src/lib/security/revalidate.ts
M src/lib/seo/feed.ts
M src/lib/seo/jsonld.ts
M src/lib/seo/sitemap.ts
M src/lib/settings/settings.ts
M src/lib/site-url.ts
M src/lib/text/defaults.ts
M src/lib/text/site-text.ts
M tests/e2e/smoke.spec.ts
M tests/security/no-log.test.ts
M tests/security/public-surface.test.ts
A tests/unit/branch.test.ts
M tests/unit/email.test.ts
M tests/unit/forms.test.ts
M tests/unit/legal-placeholders.test.ts
A tests/unit/multimedia.test.ts
M tests/unit/seo.test.ts
M tests/unit/site-text.test.ts
A V2-IMPLEMENTATION.md
```
