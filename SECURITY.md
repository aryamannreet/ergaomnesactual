# Security and anonymity: Erga Omnes

Status after Stage 6. This file lists what was built, how it was checked, and what a human still has to verify. It does not claim that the site is secure or that anyone is anonymous. Nothing here has been reviewed by a security professional or a lawyer.

**Wording rule:** the site must never promise absolute secrecy. Public wording comes from `/design/authors.md`. Any privacy, anonymity or legal text is a placeholder marked `NEEDS LEGAL REVIEW` until a qualified person writes or approves it.

## 1. What is in place

### Headers and CSP (`src/lib/security/csp.ts`, `next.config.ts`)
- Four header scopes: site, Studio, preview, private (`/api`, `/pitch`). Exactly one CSP per path.
- Site CSP: `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, images from self and `cdn.sanity.io`, Turnstile and a fixed embed allow-list for frames, `upgrade-insecure-requests` in production.
- HSTS (2 years, includeSubDomains, **no preload**), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, COOP.
- Private scope adds `no-referrer`, `no-store`, `noindex`.
- `script-src` includes `'unsafe-inline'`. This is a deliberate trade-off to keep pages statically generated (a per-request nonce would force dynamic rendering). `strictScripts` exists in the code for an experimental hash/SRI mode but is untested.
- `style-src-attr 'unsafe-inline'` is allowed for inline `style` attributes.
- The pre-paint theme script is a file (`public/theme-init.js`), not inline.

### Forms: gate order (`src/lib/forms/http.ts`)
Same-origin check, rate limit, JSON body, honeypot, Turnstile, zod validation. A filled honeypot returns a fake success and never calls Cloudflare. Applies to pitch, contact, newsletter, credit-mode change.

### Rate limiting (`src/lib/security/ratelimit.ts`)
Upstash Redis REST counters. Keys are an HMAC of the address with `RATE_LIMIT_SALT` and the UTC day, so keys cannot be reversed and rotate daily. In production it **fails closed**: no Redis or no salt means the form refuses submissions.

### Bot challenge (`src/lib/security/turnstile.ts`, `components/forms/Challenge.tsx`)
Server-side verification, hostname check, no client address sent to Cloudflare. Cloudflare's published test keys are accepted outside production only.

### Webhook (`src/lib/security/webhook.ts`, `app/api/revalidate`)
POST only, secret required (503 if unset), 100 KB cap, HMAC-SHA256 signature check, 5-minute staleness window, only known content types revalidate. Logs nothing.

### Identity isolation
- Real names and contact details are **not in Sanity**. They live in a separate Postgres vault, encrypted in the app (AES-256-GCM) before storage.
- Access goes through `src/lib/identity/access.ts` only (ESLint restricts who may import the vault). The role is checked, an **audit row is written first**, and only then is anything decrypted. If the audit write fails, nothing is decrypted.
- The audit table is append-only (database trigger) and stores actor id, role, action, record id. No personal data.
- Studio has an Identity tool (reveal and audit log) shown only to roles allowed by `can(role, "read", "identity")`. Sessions are verified server-side against Sanity (`/users/me`).

### Uploads (`src/lib/uploads/`, `app/api/upload/sanitize`)
- JPEG, PNG and WebP only, 4 MB cap, re-encoded with sharp (all metadata dropped, orientation applied, max side 3200 px), random file name.
- EXIF, XMP and IPTC name fields are read before re-encoding. A name that differs from the declared credit is **rejected** (409).
- PDFs are refused (fail closed) until a PDF library is installed.
- The Studio's default upload is disabled. The custom asset source "erga-omnes-clean" sends files through the sanitizer first.

### No-log rules
Form routes log fixed strings only: no addresses, user agents, bodies or names. ESLint forbids `console` in `src`. A test scans the form and identity code for logging of request data.

### Tests
- `tests/unit/*`: headers, rate limiting, Turnstile, webhook, identity access, uploads, form gate, vault.
- `tests/security/*`: GROQ allow-list (no spreads, no forbidden fields), the schema has no identity type or email/phone field, route inventory, credit-mode resolution, no-log checks.
- `tests/security/leak-crawl.ts` (`bun run test:leak`): seeds a sentinel pitch through the real API, then crawls every discovered page, every link found, each also as an RSC payload, all API routes by GET, search probes, and the private status page. Fails if a sentinel, an encrypted-field name or a secret name appears anywhere. It also checks the anonymous byline, that status pages are not cacheable or indexable, that staff APIs and the webhook refuse unauthenticated or forged calls, and the security headers.
- CI (`.github/workflows/ci.yml`): lint, type-check, tests, `bun audit`, leak crawl, Playwright smoke tests (the CI jobs themselves have not run yet).

Last local run: 214 unit and structural tests passed; type-check and lint clean; leak crawl passed on 50 URLs against the dev server using sample content and the in-memory vault; 34 Playwright smoke tests passed (desktop and 375px mobile), 3 skipped for pages not built yet.

## 2. What was NOT verified

- **Sitemap, RSS, JSON-LD and share images (Stage 6)** were added and crawled in dev with sample content: no identity value appeared in them. The share images are PNGs, so the crawl cannot read their text. The anonymous card was checked by eye only.
- **There is no search page or search index yet.**
- **Production build:** `bun run build` succeeds, `bun run start` served the expected headers (CSP, HSTS, nosniff) and `/kitchen-sink` returned 404. The leak crawl could **not** be run against it, because the crawl needs the vault and a Turnstile token, which need real services. Run it against a staging deployment with `LEAK_TURNSTILE_TOKEN` supplied.
- **Backups:** `scripts/backup.ts` and its planning code are unit tested. The Sanity export command and flags were checked against the installed CLI's help text. **No export or restore was run against a real dataset or database**, and `pg_dump` is not installed on the build machine. Do a full trial restore into a scratch dataset and database before launch (see `BACKUP-AND-RESTORE.md`).
- **Nothing was run against real services**: Neon, Upstash, Turnstile, Sanity webhooks, Sanity user sessions.

## 3. What a human must verify or do

**Dependencies (not installed; the install was declined)**
- Run `bun add sharp pdf-lib exifr @neondatabase/serverless`. `sharp` is currently only a transitive dependency. `package.json` and `bun.lock` are unchanged.
- Without `pdf-lib`, PDF upload stays refused.
- Neon access uses a small fetch-based client; its endpoint and headers are unverified against real Neon. Consider switching to the official driver.

**Setup**
- Run `scripts/vault-schema.sql` on the vault database. Set every variable in `.env.example`.
- Keep preview and production datasets and tokens separate. Enable 2FA on Sanity, Vercel, Neon, Upstash, Cloudflare and the domain registrar.

**Unverified assumptions about third parties**
- Sanity webhook signature format (`t=<ms>,v1=<base64url HMAC>`) and the `{_type}` projection against a real delivery.
- Shape of Sanity's `users/me` response and role names; `auth.loginMethod: "token"` and the token available to the custom tool in a real Studio.
- The Studio CSP and the custom asset source in a real Studio session.
- Editor-in-Chief as a separate role needs Sanity custom roles (a paid plan). Without it, only Administrators can read identities. Please confirm the cost before enabling.

**Design decisions to accept or change**
- `script-src 'unsafe-inline'` and `style-src-attr 'unsafe-inline'` (see above). HSTS preload is deliberately not set; decide after the domain is live.
- The sanitize endpoint is unauthenticated (same-origin, rate-limited, 4 MB). Vercel's body limit is about 4.5 MB.
- The Sanity write token cannot be scoped per document type. Treat it as highly sensitive.
- Uploads made outside the Studio asset source are not cleaned. Audit in Vision with a GROQ query for assets whose source is not "erga-omnes-clean".
- The metadata-name parsers are a safety net. The re-encode is the real control.
- Vercel and Cloudflare keep their own logs, which this code cannot control. Check their retention and privacy settings.

**Legal and privacy (needs a qualified person)**
- Privacy notice, anonymity wording, retention periods for the identity vault and audit log, rights requests under GDPR, and the legal basis for storing contributor identities. All are placeholders (`NEEDS LEGAL REVIEW`).
- Whether the encrypted-contact option and the "credit mode" promise are described accurately to contributors.

**Deferred**
- Members' display names and comments are not built.
- Scheduled publishing is not automatic. A piece in the Scheduled stage stays hidden until someone sets it to Published.
- The nightly backup workflow stores files as a private GitHub Actions artifact for 30 days. Long-term, off-site, encrypted storage is a decision for the owner.
- A penetration test or independent review before launch is recommended.
