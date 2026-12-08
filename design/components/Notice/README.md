A Notice is a bordered block that tells the reader something about the piece itself: a correction, an editor's note, a disclosure or a disclaimer.

| Kind | Fill | Where it goes | When |
| --- | --- | --- | --- |
| Correction | `red`, `on-red` text, `shadow-hard` | Top of the article, above the breadcrumb, while the piece is fresh; then the corrections log | A factual error was fixed. Say what was wrong and what is right. |
| Editor's note | `slab`, `ink` text | Top of the article | Material changes or added content that is not an error |
| Disclosure | `surface`, `ink` text | "Notes on this piece", after the body | The author or editor has a link to the subject |
| Disclaimer | `ink` fill, `ground` text, mono body | "Notes on this piece", directly under Disclosure | Always: not legal advice, opinion is the author's, how to report an error |

All have a `stroke-heavy` border in `rule`. The label is `label` style; the date, where shown, is `caption` style. Text is the serif `body-small` except the disclaimer, which is mono for a legal-notice feel.

A correction is never removed. It stays in the corrections log under the article with its date. Every article carries a disclaimer and a disclosure line; if there is nothing to disclose, the line says so.

Notices are data attached to an article, each with a `kind`, `date` and `text`, so they can be added without editing the page.
