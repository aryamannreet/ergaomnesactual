# Deploying Erga Omnes

**Nothing has been deployed.** This is the checklist for the person who deploys. Every step that touches a real account is untested: the code has been run only on a developer computer with sample content. Where a value comes from a vendor's dashboard, this file says so instead of guessing it. Marked **VERIFY** means: check the vendor's current screen or documentation, because menus and defaults change.

Please have a technical person review this plan, and a qualified legal or privacy professional review the privacy and anonymity wording, before the site goes public.

## 0. What you need

| Service | Used for | Cost (verify current pricing) |
|---|---|---|
| Domain `ergaomnes.in` | The address. Confirm it is available and buy it yourself at a registrar. | Paid, yearly. Price depends on the registrar. |
| GitHub (private repo) | Code, tests, nightly backup | Free tier is enough |
| Vercel | Hosting | Hobby is free but its terms are for non-commercial use. **VERIFY** whether a student media house qualifies, otherwise Pro is paid. |
| Sanity | Studio and content | Free plan exists. Custom roles (Editor-in-Chief, Editor, Fact-checker, Contributor) may need a paid plan. **VERIFY**. |
| Neon | Identity vault (Postgres) | Free tier |
| Upstash | Rate limiting (Redis) | Free tier |
| Cloudflare Turnstile | Bot challenge | Free |
| Buttondown | Newsletter, double opt-in | Free up to a subscriber limit. **VERIFY**. |
| Resend | Contact and pitch notification email | Free tier. Needs a verified domain. |

Do not add any other paid service without asking the project owner.

## 1. Secrets: how to handle them

- Every value below goes into Vercel's **Environment Variables**, never into the code or the repository. `.env.example` lists the names only.
- Generate random secrets on your computer: `openssl rand -base64 32`.
- Store the vault key `VAULT_ENCRYPTION_KEY` in a password manager as well. **If it is lost, the contributor identities stored in the vault cannot be recovered.**

## 2. Put the code in a private GitHub repository

1. Create a **private** repository.
2. Push the project. Check that `.env*` files (other than `.env.example`) and `backups/` are not included.
3. Check that the `ci` workflow runs and passes on the first push. It has not run yet, so fix anything it reports. It includes `bun audit`, which can fail on newly published vulnerabilities.

## 3. Sanity

1. At sanity.io/manage, create a project. Note the **Project ID**.
2. Use a dataset named `production`. Create a second dataset `staging` for tests.
3. **CORS origins** (project, API, CORS origins): add `https://ergaomnes.in` and `https://www.ergaomnes.in` with **Allow credentials** on, so the Studio at `/studio` can sign in. Add `http://localhost:3000` for local work. Add your Vercel preview address if you use one.
4. **API tokens** (project, API, Tokens):
   - `SANITY_WRITE_TOKEN`: permission **Editor**. The server uses it to create pitch records and claim wanted topics. Server only.
   - `SANITY_BACKUP_TOKEN` (used by GitHub, section 11): permission **Viewer**.
5. **Roles:** invite people (project, Members). Assign roles named exactly `administrator`, `editor-in-chief`, `editor`, `fact-checker`, `contributor`. Someone without a recognized role gets the least access. **VERIFY** which of these your Sanity plan allows. Without custom roles, only the built-in roles exist and the Editor-in-Chief, Editor, Fact-checker and Contributor separation will not work as designed.
6. **Webhook** (after the site is live on Vercel, section 5): project, API, Webhooks, Create.
   - URL: `https://ergaomnes.in/api/revalidate`
   - Dataset: `production`. Trigger on: Create, Update, Delete.
   - Projection: `{_type}`. HTTP method: POST. **Secret:** the same value as `SANITY_REVALIDATE_SECRET`.
   - The site checks the signature, rejects requests older than 5 minutes, and ignores everything except known document types. **VERIFY** with one real delivery: edit a Site text record and confirm Sanity shows a 200 response. The signature check was written from documentation and unit-tested only.
7. Load starting content (optional). The sample file in `seed/` is **sample content for testing**, not real text. Do not load it into the live dataset.

## 4. The other services

### Neon (identity vault)
1. Create a project and a database. Copy the connection string (use the one for the HTTP/serverless driver, **VERIFY** what the code expects; it is `DATABASE_URL`).
2. Run `scripts/vault-schema.sql` once, as the database owner (Neon's SQL editor works). It creates the two tables and the append-only trigger.
3. For the application, create a separate database role with only the permissions it needs (insert, select on the vault table; insert and select, but not update or delete, on the audit table). Keep the owner password out of Vercel. **VERIFY** the role setup with a technical person.
4. For backups you need a `postgres://` connection string (section 11). A read-only role is best.

### Upstash (rate limiting)
1. Create a Redis database in the region closest to your Vercel region.
2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (the REST ones).
3. Generate `RATE_LIMIT_SALT` with `openssl rand -base64 32`.
4. In production the forms **refuse submissions** if Redis or the salt is missing. That is intended.

### Cloudflare Turnstile
1. In the Cloudflare dashboard, Turnstile, add a widget.
2. Hostnames: `ergaomnes.in` and `www.ergaomnes.in` (add your Vercel preview hostname if you test there). The server also checks the hostname.
3. Copy the **site key** to `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **secret key** to `TURNSTILE_SECRET_KEY`.
4. Never use Cloudflare's published test keys in production. The code accepts them only outside production.

### Buttondown (newsletter)
1. Create the newsletter. Turn on double opt-in (the code adds subscribers as "unactivated" so Buttondown sends the confirmation email). **VERIFY** this setting and the confirmation email text.
2. Settings, API: copy the key to `BUTTONDOWN_API_KEY`.
3. Write the newsletter's footer and unsubscribe wording to meet the legal requirements that apply to you. **NEEDS LEGAL REVIEW.**
4. Subscribers live in Buttondown, not in the Studio or backups. Export them from Buttondown occasionally.

### Resend (email)
1. Add the domain `ergaomnes.in` in Resend. Resend then **shows you the DNS records to add** (section 6). Do not type records from memory.
2. When the domain shows **Verified**, create an API key: `RESEND_API_KEY`.
3. `MAIL_FROM`, for example `Erga Omnes <hello@ergaomnes.in>`, must be an address on the verified domain.
4. `CONTACT_TO_EMAIL`: where contact messages and new-pitch notices go. If empty, the address in Studio Settings is used. Use a shared team mailbox, not a personal one. Make sure that mailbox can receive mail (section 6).

## 5. Vercel

1. Add a new project from the private GitHub repository. Framework: Next.js. Build command: `bun run build` is the default through `package.json`. **VERIFY** that Vercel detects Bun from `bun.lock`.
2. Add environment variables for **Production** (and Preview, with the `staging` dataset and separate tokens, never production secrets):

```
NEXT_PUBLIC_SANITY_PROJECT_ID
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_SANITY_API_VERSION=2026-01-01
NEXT_PUBLIC_SITE_URL=https://ergaomnes.in
SANITY_WRITE_TOKEN
VAULT_ENCRYPTION_KEY
DATABASE_URL
BUTTONDOWN_API_KEY
RESEND_API_KEY
MAIL_FROM
CONTACT_TO_EMAIL
NEXT_PUBLIC_TURNSTILE_SITE_KEY
TURNSTILE_SECRET_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
RATE_LIMIT_SALT
SANITY_REVALIDATE_SECRET
```

   Only the variables starting with `NEXT_PUBLIC_` are visible to browsers. Mark the rest as sensitive.
3. Deploy once to the `*.vercel.app` address and run the checks in section 8 **before** pointing the real domain at it.
4. Add the domains in Vercel, Settings, Domains: `ergaomnes.in` (primary) and `www.ergaomnes.in` (redirect to the primary).

## 6. DNS records for ErgaOmnes.in

You edit these at whoever hosts the DNS for the domain (usually the registrar). **Use the values Vercel, Resend and your mail host display.** The values below are the usual shape, not guaranteed. **VERIFY** each against the dashboard.

| Type | Name | Value | For |
|---|---|---|---|
| A | `@` (the bare domain) | the IPv4 address Vercel shows under Domains (commonly `76.76.21.21`, **VERIFY**) | The site |
| CNAME | `www` | the target Vercel shows (commonly `cname.vercel-dns.com`, **VERIFY**) | www redirect |
| TXT / CNAME | names Resend shows (typically a DKIM key and an SPF record on a sub-domain such as `send`) | exactly as Resend shows | Sending email as `@ergaomnes.in` |
| MX | `@` | your mailbox provider's values | **Receiving** mail at `hello@ergaomnes.in` (Resend only sends; you need a mailbox provider to receive) |
| TXT | `_dmarc` | for example `v=DMARC1; p=none; rua=mailto:...` as a starting point. **VERIFY** the policy with a technical person. | Email authentication |

Notes:
- If you already have an SPF record for your mailbox provider, merge Resend's entry into it. A domain may have only one SPF record.
- Changes can take from minutes to a day to spread. Vercel issues the HTTPS certificate once the records are right.
- The site sends the HSTS header (2 years, subdomains, no preload). Once the domain is on HTTPS, browsers will refuse plain HTTP on it for that long. Make sure every sub-domain you use also supports HTTPS before launch.
- Do not turn on a Cloudflare proxy in front of Vercel unless a technical person has reviewed it.

## 7. First sign-in

1. Open `https://ergaomnes.in/studio`. Sign in with the first Admin account.
2. In **Settings**, fill in the site name, contact email, menus, footer and Write for us details.
3. Add your people, sections and first content.
4. Create the legal pages (Terms, Privacy, and so on) with text approved by a qualified person. Until then leave them out of the menus.

## 8. Checks before the domain goes public

Run these against the `*.vercel.app` address, then again on the real domain.

- [ ] Home, Writing, Team, Gallery, Write for us, Contact, Newsletter load and look right, in Concrete and Night.
- [ ] `/sitemap.xml`, `/robots.txt` and `/feed.xml` work. `robots.txt` points to the sitemap on `https://ergaomnes.in`.
- [ ] Publish one test article. It appears on the site within a few minutes (this proves the webhook).
- [ ] An **anonymous** test article shows "Anonymous contributor" on the page, in the feed, in the page source structured data and on the share card.
- [ ] Share a page address into a chat or a preview tool and check the card.
- [ ] Submit the Write for us form with a test pitch. Check the confirmation text, the private status link, the notification email, and that the **Identity** tool shows the details only to an Admin or Editor-in-Chief.
- [ ] Newsletter: sign up with your own address, receive Buttondown's confirmation, confirm, and unsubscribe.
- [ ] Contact form: send one message, confirm it arrives.
- [ ] Forms refuse an obvious bot (curl without the challenge token) and a burst of submissions is rate limited.
- [ ] Browser developer tools: no errors on the console, headers present (Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options).
- [ ] Run the leak crawl against the deployed address with a Turnstile token you obtained for the test: `LEAK_BASE_URL=https://... LEAK_TURNSTILE_TOKEN=... bun run test:leak`. It writes a test pitch; do it on staging, not on the live dataset.
- [ ] Delete the test content and test pitch records.
- [ ] Run a backup and a practice restore (`BACKUP-AND-RESTORE.md`).
- [ ] Decide on analytics. The site has none and sets no tracking. If you want any, choose a privacy-friendly tool, get the policy text reviewed and tell the project owner (it changes the privacy wording and may need consent).

## 9. Things the code does not do yet

- No About page and no Search page. `about` and `search` are reserved addresses with nothing behind them.
- No automatic scheduled publishing.
- No draft preview links for people outside the Studio.
- No dashboard and no public correction-request form.
- The share images use a standard system font, not the brand font Archivo Black.

## 10. Updating the site later

Push to the main branch, wait for `ci` to pass, and Vercel deploys. A person with the right to deploy approves and watches each production deploy. Content changes need no deploy.

## 11. Nightly backup

Add three secrets to the GitHub repository, as described in `BACKUP-AND-RESTORE.md` (`NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_BACKUP_TOKEN`, `BACKUP_DATABASE_URL`), and start the **backup** workflow once by hand to confirm it succeeds.

## Human sign-off

A qualified person must review and approve this deployment plan, the privacy, terms and anonymity wording, and the data-retention periods for the identity vault and audit log before launch. Nobody should deploy to production on the strength of this file alone.
