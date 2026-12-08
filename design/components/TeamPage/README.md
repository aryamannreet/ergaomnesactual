The Team Page shows everyone behind Erga Omnes: the founding team with photos, editors and leads, advisers, and a filterable list of all contributors.

**Sections, top to bottom.**

1. **Header.** A "The team" tag, a `stroke-block` rule, a `display` headline and a `lede`. The lede states the contributor rights promise.
2. **Founding team.** The three core people (Editor-in-Chief, Managing Editor, Fact-check and Legal Review Lead) as large cards: a 4:5 photo frame, name in `--font-display`, role in `red-text` uppercase mono, a two sentence bio and links. `surface` card, `stroke-heavy` border, `shadow-hard`.
3. **Editors and leads.** Section editors and the design lead as four smaller cards in a row. Same structure, smaller type and a one-line bio.
4. **Advisers.** `slab` blocks with name and affiliation. No photos required.
5. **Contributors.** Section filter chips (multi-state, `aria-pressed`), then a table with four columns: name, section, number of pieces and latest piece. Rows are separated by `stroke-hair` rules; hover fills a row with `mark`. Sorted by most recent piece, with a count that updates when a filter is chosen.
6. **Join block.** A `red` block with `on-red` text: "Write for Erga Omnes", a rights line, and a "Pitch a piece" button.

**Pen names and anonymity.** Pen-name contributors appear in the contributor list under the pen name with their own author page. Anonymous contributors are not listed individually; the page may show a count such as "and anonymous contributors". Real identities never appear on this page.

**Photos.** Mono treatment, 4:5, square corners. On hover the frame backdrop turns `red` and the photo multiplies onto it (120ms). A person without a photo shows the `slab` block with the mark. Everyone consents to their photo, name and bio, and can ask to change or remove them.

**Contributor policy.** Anyone with a published piece appears automatically in the contributors list. Core team members are marked by role; contributors are not volunteers and the page never calls them that.

**Data.** Everything on this page is read from people records (name, role, tier, photo, bio, links, section) and from the published articles: the contributor list and the piece counts are computed, never typed. See the dynamic website rules. The preview shows placeholder names and photos.
