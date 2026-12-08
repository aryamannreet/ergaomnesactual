Marginalia are the notes in the article's right margin: plain-language explanations of terms from the article, and the sources behind its claims, placed beside the paragraph they belong to.

**Glossed term.** In the text a term has a `stroke-rule` underline in `red-text` and a small lettered superscript (a, b, c). The matching note sits in the margin: `surface` block, `stroke-rule` border, a `label` line reading "Gloss a", the term in `h4` (`--font-display`), a one or two sentence definition in the serif, and a link "In the glossary". Definitions are plain language, never longer than 30 words.

**Source tab.** For the first citations in a piece, a `slab` tab in the margin shows the number and short source ("[2] Statute of the ICJ, art. 41") in `caption`-style mono, so a reader sees the source without leaving the paragraph. The full entry stays in the record.

**Interaction.** Hover or focus on a term wipes a `mark` highlight across it in 6 steps and moves the matching note 8px toward the text with a `shadow-red` (240ms). The reverse works too: hovering a note highlights its term. Notes stay linked by keyboard: focusing a term focuses the same highlight on its note.

**Mobile.** Under 760px the margin disappears. Each gloss becomes an expandable block directly under its paragraph (summary in `mark`, text in the serif), and source tabs become inline tags.

**Data.** Terms come from the shared glossary, so a term defined once appears everywhere it is used and builds the public glossary page automatically. Placeholder definitions in the preview are illustrative; real ones are written and checked by an editor.
