The Article Card is the unit of the home page and archive: a bordered block holding a treated image, a label, a headline, a dek and a metadata line.

Structure: `surface` background, `stroke-heavy` border in `rule`, `shadow-hard`. The image sits above a `stroke-heavy` divider (red overprint for the lead, slab for the rest). Inside the body a `stroke-block` top rule leads to the Tag, an `h3` headline in `--font-display`, a `body-small` dek in the serif, and a `caption`-style metadata line in uppercase mono.

Hover moves the card 4px and turns the shadow `red`; press removes the shadow; focus shows a 4px `focus` outline. The whole card is one link. Under `prefers-reduced-motion` the transition is off. The lead card uses a larger headline (36px); other cards 28px.

The consumer provides the headline, dek, label, date, reading time, author and image.
