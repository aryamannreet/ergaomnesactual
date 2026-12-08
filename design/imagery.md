# Imagery

Images in Erga Omnes are **grayscale first**. Color comes from one of four fixed treatments, so every image, from any source, looks like it belongs to the same record.

## The four treatments

| Treatment | Look | Use for |
| --- | --- | --- |
| **Mono** (default) | High-contrast grayscale | Article heroes, cards, portraits |
| **Halftone** | Grayscale with a 6px dot screen | Politics and activism pieces, social covers |
| **Red overprint** | Grayscale multiplied over `red`, giving a red and black two-tone | The lead story, launch visuals |
| **Mark crop** | Mono with a `mark` strip across part of the frame | Opinion pieces, quotes |

Every treated image gets a `stroke-heavy` border in `rule` and `shadow-hard-sm`. Corners are square. Crops are hard rectangles.

## CSS recipes

```css
/* Mono */
.img-mono { filter: grayscale(1) contrast(1.35) brightness(.95); }

/* Halftone: dot screen over mono */
.img-halftone { position: relative; }
.img-halftone::after { content: ""; position: absolute; inset: 0; mix-blend-mode: multiply;
  background: radial-gradient(circle, var(--rule) 1.2px, transparent 1.6px) 0 0 / 6px 6px; opacity: .55; }

/* Red overprint: grayscale multiplied onto a red fill */
.img-red { background: var(--red); }
.img-red > img { filter: grayscale(1) contrast(1.35); mix-blend-mode: multiply; }

/* Mark crop: yellow strip across the lower third */
.img-mark { position: relative; }
.img-mark::after { content: ""; position: absolute; left: 0; right: 0; bottom: 12%; height: 28%;
  background: var(--mark); mix-blend-mode: multiply; }
```

## Aspect ratios

| Use | Size | Ratio |
| --- | --- | --- |
| Article hero and link preview | 1200 x 630 px | 1.91:1 |
| Card | 800 x 600 px | 4:3 |
| Instagram carousel | 1080 x 1350 px | 4:5 |
| Profile picture | 400 x 400 px | 1:1, logo mark only |

## What to photograph or choose

Subjects that fit: documents and stamped paper, hands writing or holding paper, courtroom and government architecture, concrete and steel, maps, redacted text, crowds seen from above, empty chambers, bound volumes.

Avoid: gavels, scales of justice, globes, handshakes, flags as decoration, smiling stock-photo professionals, and any image of a private person without consent.

## Rules

1. Credit every image in `caption` style directly under it, and keep the license on file.
2. Every image has alt text that says what it shows, not what it means.
3. Do not use photographs of victims of violence or identifiable minors.
4. Never stretch, rotate, or add rounded corners.
5. If an image cannot be licensed or checked, use a typographic block instead: a `slab` or `red` rectangle with the headline set in `display`.

## Gallery images

Gallery items follow the same four treatments. Policy on consent, verification, licences and takedown is in the Gallery policy section.
