The Article Page is the template for every piece: a header, a hero image, a sticky left rail, the reading column, a margin column for explained terms, then notes, the record and the author. Its job is to show the reader how much of the piece they can check.

**Order, top to bottom.** Breadcrumb, Tag, `stroke-block` rule, `h1`, `lede`, byline row, the Record stamp, hero image with credit, body, Notes on this piece, The record, About the author, corrections log, newsletter block.

**Where everything goes.**

| Thing | Place |
| --- | --- |
| Label | Tag above the title |
| Record stamp (checked date, second reader, term count) | Top right of the header, next to the title |
| Corrections or editor's note about a change | A Notice at the very top, above the breadcrumb, while the piece is fresh |
| Explained terms | The margin column, beside the paragraph that uses them |
| Citation numbers | Superscript `[1]` in `red-text` mono after the claim |
| Citations and links to primary sources | The Citations block, titled "The record", after the notes |
| Disclosure and disclaimer | "Notes on this piece", directly after the body and before The record |
| Author biography | After The record, as the About the author block |
| Corrections log | Under the author block |
| Newsletter | Final red block |

**Layout.** Three columns at 1200px: a 160px rail, a 640px reading column (about 66 characters of `body` text) and a 320px margin column, with `space-5` gutters. The rail is sticky and holds the contents list, the current section (shown with a `mark` fill), and Cite, Copy link and Print buttons. Below 1000px the rail moves above the body and margin notes become inline expanders under their paragraph.

**Marginalia.** See the Marginalia component. Glossed terms carry a `red-text` underline and a lettered superscript in the text; hovering or focusing a term highlights its note in the margin, and the reverse. The record is the Citations component.

Every field is data: the page is assembled from the article record, its terms, citations, notices and author. See the dynamic website rules. The preview is sample copy for layout; check every citation before publishing a real piece.
