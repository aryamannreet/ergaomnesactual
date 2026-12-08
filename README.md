# Erga Omnes: how to run the site

This guide is for the people who edit the site. You do not need to know how to code. Everything below happens in the **Studio**, the editing area at `your-site-address/studio` (for example `ergaomnes.in/studio`). Sign in there with the account you were invited with.

If a step here does not match what you see on screen, stop and tell a technical person. Parts of the site have been tested only with sample content, not yet with the live accounts (see "Not built yet or not yet checked" at the end).

## The basics

- Pieces of content are called **documents**. The left menu lists the kinds: Articles, Papers, Pages, Pitches, Site text, and so on.
- Changes are saved as a **draft** while you type. Nothing is public until the piece has the stage **Published** (articles and papers) and you press **Publish** in the Studio.
- The public site refreshes by itself shortly after you publish. If something looks old after a few minutes, tell a technical person.
- What you see in the menu depends on your role. Contributors see only their own drafts. Only Admins and the Editor-in-Chief can publish or schedule, and only they can open private contributor details.
- Colors, fonts and layout are fixed in code on purpose. You change words, pictures and structure, not the design.

## 1. Edit text on the site

There are two places.

**Words that belong to one page** (an article, a custom page, the About text on a page you built): open that document and edit it.

**Words that are part of the site itself** (button labels, form messages, the ticker's labels, empty-state messages, footer wording):

1. Open **Site text** in the left menu.
2. Click **Create**. In **Key**, choose the entry you want to change. The Studio only accepts keys the site already knows, and each key can be used once. If the key already exists, open that one instead of creating another.
3. Type the new words in **Value**. Keep any `{curly brackets}` exactly as they are. They are filled in automatically (for example `{days}` becomes a number).
4. Publish. If you delete a Site text record, the original wording comes back.

**Menus, footer line, social links, the contact address and the home page order** are in **Settings** (one record, in the left menu), under the tabs General, Menus and footer, Home page, and Search and sharing.

## 2. Create a new page (Terms, Privacy, and so on)

1. Open **Pages**, then **Create**.
2. Fill in **Title** and **Web address** (the part after the site name, for example `terms`). Some addresses are reserved because the site already uses them (`team`, `writing`, `gallery`, `contact`, `about`, `search` and others). The Studio refuses them and explains why.
3. Add **blocks** in the order you want them: hero, rich text, image, pull quote, two columns, FAQ, team grid, article list, gallery strip, newsletter signup, call to action, table, embed, notice, divider. Drag blocks to reorder them.
4. Every image needs **alt text** (a short description for people who cannot see it) and a **credit**.
5. Fill in the search title, description and share image if you want something other than the defaults.
6. Set the status and publish. To make the page appear in the header or footer, add it in **Settings, Menus and footer**.

**Legal pages:** write the text yourself or have a qualified person write it. Terms, Privacy, Disclaimer and anonymity wording must be reviewed by a legal professional before they go live. Do not copy text from another site.

## 3. Publish an article

1. Open **Articles**, then **Create**. Fill in the title, summary, section, author and cover image (with alt text and credit), and write the text.
2. **Credit:** the author's *credit mode* decides what readers see. "Real" shows the name and a profile page. "Pen name" shows the pen name and its own profile page. "Anonymous" shows "Anonymous contributor" and no link or bio. Do not type a real name into the article body for an anonymous or pen-name piece.
3. Add side-margin glossary terms and citations where useful (these are separate documents, linked from the article).
4. Move the **Stage** along as the piece moves through the team: Draft, In edit, Fact-check, Ready. Each role can move a piece only some steps (an Editor cannot publish; a Fact-checker moves Fact-check to Ready).
5. When it is ready, an Admin or the Editor-in-Chief sets **Stage** to **Published**, sets **Published at**, and presses **Publish**.
6. Check the live page. Check the title, the byline and the share image.

**Scheduling:** the stage "Scheduled" and the date field exist, but **nothing publishes automatically yet**. A scheduled piece stays hidden until a person sets it to Published.

## 4. Handle a pitch

Pitches arrive from the Write for us form as records in **Pitches**. Contributors give a working title, a short pitch and how they want to be credited. Their real name and email are **not** in the pitch record. They are stored separately and encrypted.

1. Open **Pitches**. New ones have the status **Received**.
2. Read it and set the **Status**: In review, then Accepted or Declined, then Draft due, Editing, Scheduled, Published (or Withdrawn). The writer sees these steps on their private status page.
3. To reply, an **Admin or the Editor-in-Chief** opens the **Identity** tool in the Studio to see the contact details. Every time someone opens a record, it is written to a log. Look only when you need to reply.
4. Reply from your own mail. Tell the writer you reply within the number of days set in Settings (Write for us).
5. **Credit can be changed by the writer** from their private link until the piece reaches the stage Scheduled. From Scheduled, Published or Withdrawn it is locked.
6. Use **Internal notes** for working notes. **Never type a real name, email or phone number there.**
7. If you accept it, create the article, link the author, and set the credit to match what the writer chose in the pitch (this is done by hand; it does not carry over automatically).

The writer's private link is the only way they can follow their pitch. We cannot look it up for them. If they lose it, ask them to send a new pitch.

## 5. Post a correction

A correction never silently changes the article. It is added as a visible note, with a date.

1. Fix the text in the article if needed, and set **Last substantive update** to now.
2. Open **Notices and corrections**, then **Create**.
3. **Kind:** Correction. **Applies to:** pick the article or paper. **Date:** today. **Text:** say what was wrong and what it says now, in plain words (up to 800 characters).
4. Leave **Show at the top of the piece** switched on while the change is fresh. The notice always stays in the article's corrections log, even when it is no longer shown at the top.
5. Publish, then check the live article.

If a reader sent a correction request (**Correction requests**), set its status (Checking, Corrected or Declined) and link the notice you wrote. At the moment readers cannot send correction requests from a public form. They email the contact address.

## Who can do what

| Role | Can |
|---|---|
| Admin | everything, including users |
| Editor-in-Chief | everything except users and roles; opens private contributor details |
| Editor | edits and moves pieces through the early stages; cannot schedule or publish |
| Fact-checker | moves a piece from Fact-check to Ready |
| Contributor | writes and edits only their own drafts; cannot publish |

These limits are enforced by the server, not just by hiding menu items. Using the Editor-in-Chief role (and other custom roles) in Sanity may need a paid Sanity plan; ask a technical person.

## Backups

The site is backed up every night once set up. How to set it up and how to restore: `BACKUP-AND-RESTORE.md`.

## Not built yet or not yet checked

Please do not promise any of these to readers:

- **About page and Search page.** There is no Search page. The address `about` is reserved but no page exists for it.
- **A custom "page not found" page** that uses the site's editable wording.
- **Draft preview links** for people outside the Studio.
- **Automatic scheduled publishing** (see above).
- **The dashboard** (counts of pitches, drafts, correction requests).
- **A public correction-request form.**
- Everything has been tested with sample content on a developer's computer, **not** with the live Sanity, Neon, Buttondown, Resend, Turnstile and Upstash accounts. Expect to fix small things on first contact with the real services.
- **Privacy, anonymity and legal wording** across the site is placeholder text marked `NEEDS LEGAL REVIEW`. The site must never promise absolute secrecy. A qualified legal or privacy professional should review it before launch.

## For the technical person

- `DEPLOY.md`: exact steps for Vercel, Sanity, Buttondown, Resend, Turnstile, Upstash, Neon and the DNS records.
- `SECURITY.md`: what is protected, how it was checked, and what a human must still verify.
- `BACKUP-AND-RESTORE.md`: backups and recovery.
- Commands: `bun run dev` (local site), `bun run lint`, `bun run typecheck`, `bun run test`, `bun run test:e2e` (browser tests; needs Google Chrome), `bun run test:leak` (needs the dev server running), `bun run build`, `bun run backup`.
