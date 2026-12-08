# Backup and restore

**Status:** the scripts and the nightly workflow are written. They have **not** been run against a real Sanity project or database. Do one full practice restore (section 4) before launch. Please have a technical person confirm the steps work in your accounts before you rely on them.

## What is backed up

| What | Where it lives | Backed up by |
|---|---|---|
| Articles, papers, pages, people profiles, pitches, settings, site text, images | Sanity | `sanity datasets export` (a `.tar.gz` with all documents and images) |
| Contributors' real names and emails (encrypted) and the access log | Neon Postgres (the "vault") | `pg_dump` (a `.sql.gz`) |
| Newsletter subscribers | Buttondown | Not covered. Export from Buttondown (Settings, Export) now and then. |
| The encryption key `VAULT_ENCRYPTION_KEY` | Your password manager | **Not in any backup file. See section 3.** |

## 1. Nightly backup (automatic)

`.github/workflows/backup.yml` runs every night at 03:17 UTC and can be started by hand from the repository's **Actions** tab. It keeps the files for 30 days as a downloadable "artifact".

One-time setup, in the repository under **Settings, Secrets and variables, Actions**, add:

- `NEXT_PUBLIC_SANITY_PROJECT_ID`: your Sanity project id.
- `SANITY_BACKUP_TOKEN`: a Sanity API token with **Viewer** permission (manage.sanity.io, your project, API, Tokens). Read-only is enough to export.
- `BACKUP_DATABASE_URL`: the Neon connection string (starts with `postgres://`), from a **read-only** database user if you can create one.

**The repository must stay private.** The backup contains unpublished drafts and the encrypted vault.

## 2. Backup by hand

Needs Bun and the Postgres client (`pg_dump`) on your computer.

```bash
export NEXT_PUBLIC_SANITY_PROJECT_ID=your-project-id
export SANITY_AUTH_TOKEN=your-viewer-token
export BACKUP_DATABASE_URL='postgres://...'
bun run backup
```

Files appear in `backups/` (ignored by git). The command prints `OK` or `FAILED` for each part and exits with an error if any part failed.

Store at least one copy somewhere other than GitHub (for example an encrypted drive). Treat the files as confidential.

## 3. The vault key

The vault dump holds only encrypted values. **Without `VAULT_ENCRYPTION_KEY` the contributor identities in it cannot be read, by anyone, including you.** Keep the key in a password manager, in a different place from the backup files. Do not put it in the repository. If the key is lost, those identities are gone for good.

## 4. Restore

Practice this in a scratch dataset and a scratch database first. Never restore over production as a test.

### Sanity (content and images)

1. Download a backup file (from the Actions run, or from your own copy) and unzip it only if you need to look inside. The import reads the `.tar.gz` directly.
2. Create a target dataset (for a practice run, `restore-test`):

```bash
bunx sanity datasets create restore-test
```

3. Import. Use a token with **Editor** permission:

```bash
SANITY_IMPORT_TOKEN=your-editor-token bunx sanity datasets import sanity-production-YYYYMMDDTHHMMSSZ.tar.gz --dataset restore-test --missing
```

   `--missing` adds only what is not there yet. To overwrite documents that already exist with the backed-up versions, use `--replace` instead. Choose on purpose: `--replace` discards newer edits.
4. Open the Studio pointed at that dataset (set `NEXT_PUBLIC_SANITY_DATASET=restore-test`) and check that articles, images and settings are there.
5. For a real recovery, import into `production` the same way, then trigger a rebuild on Vercel so the site picks the content up.

### Identity vault

1. Create an empty Neon database (or branch).
2. Load the dump:

```bash
gunzip -c vault-YYYYMMDDTHHMMSSZ.sql.gz | psql "postgres://...target..."
```

3. Point `DATABASE_URL` at it and make sure `VAULT_ENCRYPTION_KEY` is the **original** key.
4. In the Studio's Identity tool, open one known record to confirm it decrypts. This also writes an audit row, which is expected.
5. The access log table refuses edits and deletes by design. If you must restore into a database that already has rows, ask a technical person; do not drop the trigger casually.

## 5. What is not verified

- No export or restore has been run against real accounts (see top of this page).
- The Sanity commands were checked against the installed CLI's help text only.
- The 30-day retention and GitHub as the storage place are defaults, not a decision. Retention periods for personal data need review by a qualified legal or privacy professional (`NEEDS LEGAL REVIEW`).
