Buttons are square blocks with a thick border, uppercase mono text and a hard offset shadow. The set covers every action the site needs: buttons, text links, icon squares, filter chips, a segmented control, the newsletter form and pagination.

**Kinds.** Default (`ink` fill, `ground` text) is the main action. Accent (`red` fill, `on-red` text) is the single loudest action on a page, such as Subscribe. Ghost (`surface` fill) is secondary. Disabled uses `slab` with `ink-muted` text and no shadow. Loading keeps the label and fills a yellow bar along the bottom edge in 12 steps.

**Sizes.** Small 36px, medium 48px, large 64px. Tap targets are never below 36px visually and 44px in touch layouts.

**Arrow button and text link.** The arrow slides 6px on hover (240ms). The text link is uppercase mono with a thick `red-text` underline that turns into a `mark` fill on hover.

**Chips and segments.** Chips are multi-select filters for the archive and contributor lists; selected chips fill with `ink`. A segmented control picks one option, such as Concrete or Night. Both use `aria-pressed`.

**Newsletter form.** An input and an accent button joined into one block under a single `shadow-hard`. The input has a `stroke-heavy` border and `ink-muted` placeholder text.

**Pagination.** Square 44px buttons; the current page is filled with `ink` and marked `aria-current="page"`.

**States.** Hover shifts 2px and turns the shadow `red` (120ms); press moves 4px and removes the shadow; focus shows a 4px `focus` outline with a 4px offset. Under `prefers-reduced-motion` transitions and the loading bar animation are removed.

Labels are imperative: "Read the explainer", never "Click here". One accent button per screen.
