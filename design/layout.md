# Layout and templates

Pages are built from **blocks**: large rectangles with thick borders, stacked on a grid. Think of a legal notice pinned to a concrete wall.

## Grid

- 12 columns, 24px gutters (`space-4`), content width 1200px.
- Reading column: 7 of 12 columns, about 66 characters of `body` text.
- Bands are separated by `space-6`; a hero band by `space-7` above and below.
- Mobile: single column, `space-3` margins, headlines drop one step (display to h1, h1 to h2).

## Page anatomy

**Masthead.** Logo left, mono navigation right, a `stroke-heavy` rule underneath, and the citation ticker below that.

**Home.** One lead story in a wide block (red overprint image, `display` headline), then a 3-column grid of cards, then the newsletter block in `red` with `on-red` text.

**Article.** See the Article Page component for the full anatomy: label tag, `stroke-block` rule, `h1`, `lede`, byline and Record stamp, hero image with credit, a three-column body (sticky rail, 7-column reading text, margin column for Marginalia), a pull quote, Notes on this piece (disclosure and disclaimer), The record (citations), About the author, the corrections log, and the newsletter block.

**Writing.** See the Writing Index component: Articles and Papers tabs with shared filters and search. Papers use the Paper Page component.

**Gallery.** See the Gallery component and the Gallery policy section.

**Write for us.** See the Write For Us component and the Authors and community section.

**Archive.** A table of rows with a `stroke-hair` rule between them: date in `caption`, title in `h3`, label tag, pillar in `label`.

**Team page.** See the Team Page component: founding team with photos, editors and leads, advisers, a filterable contributor list built from published articles, and a join block.

**Standards page.** The editorial charter set as a numbered list, each item in `h3` with `body-small` explanation. This page should look the most severe of all.

## Social templates

| Template | Size | Layout |
| --- | --- | --- |
| Carousel cover | 1080 x 1350 | `ink` ground, label tag top left, `display` headline, mono footer with ergaomnes.in |
| Carousel content | 1080 x 1350 | `ground`, large numeral in `red-text`, `body` text, mono footer |
| Carousel final | 1080 x 1350 | `red` ground, `on-red` text, button block with the newsletter call to action |
| Quote card | 1080 x 1350 | `slab` ground, `pull-quote` with one `mark` phrase, attribution in mono |
| Announcement | 1080 x 1350 | `mark` ground, `on-mark` text, hard border |
| Newsletter header | 1200 x 300 | `ink` ground, wordmark, issue date in mono |

## Accessibility

- All text pairs in the token notes meet 4.5:1 in both themes.
- Focus ring: 4px `focus` outline with 4px offset on every interactive element.
- Never use color alone to carry meaning: labels carry words, not just fills.
- Tap targets at least 44px.
- Respect reduced motion and the system theme (`prefers-color-scheme` selects Concrete or Night).

## Dynamic pages

Every page above is generated from records, never hand-written. See the Dynamic website rules.
