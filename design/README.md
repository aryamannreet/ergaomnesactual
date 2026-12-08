# Erga Omnes

Erga Omnes is a student journal of international law, legal philosophy, politics and activism. This system makes it look like what it is: a publication that argues in public, shows its sources, and does not decorate. Its tagline is "Law, thought and action, owed to everyone."

The look is **brutalist legal**: raw concrete, hard black rules, one verdict red, one highlighter yellow, square corners and solid offset shadows. It borrows the bluntness of a legal notice and the authority of a court record, then refuses to be polite about it.

## Content fundamentals

**Voice.** Direct, precise, argumentative but fair. Explain first, opine second, and say which one you are doing.

- Lead with the point. "The court ordered X." not "In a landmark development..."
- Define a legal term once, in one line, the first time it appears.
- Cite the primary source. Case names, article numbers and resolution numbers are set in the `cite` style.
- Say what is uncertain. "The ruling does not say whether..." is allowed and encouraged.
- Short sentences in headlines. Headlines state the claim: "Sanctions rarely end wars", not "Do sanctions work?"

**Case.** Headlines in sentence case. Labels, navigation and buttons in uppercase mono. The name is always written "Erga Omnes", never all caps in running text.

**Labels.** Every piece carries one of four labels, shown with the Tag component:

| Label | Fill | Meaning |
| --- | --- | --- |
| Explainer | `ink` | Describes. No verdict. |
| Analysis | `red` | Argues from evidence. |
| Opinion | `mark` | The author's view. |
| Guide | `slab` | Practical how-to. |

**Examples of the voice.**

- Headline: "What the court actually ordered"
- Dek: "A plain reading of the operative paragraphs, and what they leave open."
- Correction note: "Corrected 12 Dec: the resolution number was 2334, not 2343."
- Button: "READ THE EXPLAINER"

## Visual foundations

**Color.** Two themes, Concrete (light) and Night (dark), both built from the same five roles.

- **Ground and ink** carry nearly everything: `ground` for the page, `ink` for text, `rule` for borders.
- **`red`** is a fill color for the loudest things: the Analysis label, the primary action, the logo dot, big shapes. For red text or thin red lines use `red-text`, which is darker in Concrete and lighter in Night so it stays readable.
- **`mark`** is the highlighter. One highlighted phrase per screen, always with `on-mark` text.
- **`slab`** is the quiet second concrete, for image backdrops and the Guide label.

**Type.** Three voices, each with one job.

- **Archivo Black** (`--font-display`) for headlines. Heavy, tight, sentence case.
- **Source Serif 4** (`--font-serif`) for reading. Generous leading, 19px body.
- **JetBrains Mono** (`--font-mono`) for the record: labels, dates, citations, buttons.

**Shape.** Every corner is square (`radius-none`). The only circle is the logo's ring and dot (`radius-round`).

**Borders and shadows.** Borders are thick and black: `stroke-heavy` on cards and images, `stroke-rule` on tags and small controls, `stroke-block` for the top rule above a headline. Shadows are solid offset blocks (`shadow-hard`), never blurred. On hover a card's shadow turns red (`shadow-red`); on press it collapses to zero.

**Spacing.** A 4px base, with big gaps between bands (`space-6`, `space-7`) so pages breathe against all that weight.

**Backgrounds.** Flat ground, flat blocks. No gradients, no glass, no blur, no textures, no rounded cards, no left-border cards. Color arrives as large solid rectangles, not as tints.

**Motion.** Weighted and composed: blocks rise, settle and rest, and highlights and rules are drawn in many small steps. Nothing bounces, springs or rushes. See the Motion section.

**Imagery.** Grayscale first, one of four treatments, no clichés. See the Imagery section.

## Iconography

There is no icon set. Where a symbol is needed, use typography first: an arrow `→`, a slash `/`, a footnote number, a plus `+` in mono. Icons that are unavoidable (search, menu, share) are square-cornered, 2px stroke, drawn on a 24px grid, in `ink`. No filled icons, no emoji, no gavels, scales of justice or globes. The logo mark is the only pictorial element.

## Logo

The mark is a solid block with a ring and a dot cut out of it: one voice inside the circle of everyone. Use it alone as a profile picture and favicon. The wordmark is "Erga Omnes" in Archivo Black with the "O" of Omnes drawn as a ring with a dot (see the Logo component).

- Clear space: the height of the mark's ring on every side.
- Colors: `ink` on ground, `ground` on ink blocks, `red` on ground or slab. Never on yellow except in ink.
- Minimum size: mark 24px, wordmark 120px wide.
- Never rotate, outline, add a shadow, or round the corners.

## Usage rules

1. Every card, image and input has a `stroke-heavy` or `stroke-rule` border in `rule`.
2. Red text is `red-text`. Red fills are `red` with `on-red` on top.
3. One `mark` highlight per screen.
4. Headlines in `display` styles, sentence case. Metadata in `label` or `caption`, never in the serif.
5. No shadow is ever blurred, no corner is ever rounded.
6. Respect `prefers-reduced-motion`: every animation has an instant fallback.
7. Text meets 4.5:1 contrast in both themes; all pairings listed in the token notes meet it.
8. Articles show their working: terms explained in the margin, a numbered record of citations, and notes on disclosure and disclaimers (see Article Page).
9. New writers come first: the Write For Us page states what is expected, how long it takes, who helps and what authors keep (see Authors and community).
10. Images in the gallery are credited, captioned and consented, and shown through an Image Treatment (see Gallery policy).
11. The team controls every word, page and menu from one admin panel, and the site follows the security requirements (see Admin panel and security requirements).
12. The website is fully dynamic: every page is assembled from records and tokens (see Dynamic website rules).

## What the consumer provides

Article text, images with credit and alt text, and the Google Fonts links for Archivo Black, Source Serif 4 and JetBrains Mono (or self-hosted copies).
