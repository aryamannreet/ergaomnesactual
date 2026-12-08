The Writing Index is the single page where all published work lives, split into two tabs: Articles (short, weekly) and Papers (long, peer reviewed).

**Layout.** A `display` headline and a short `lede`, then a segmented tab control (Articles with its count, Papers with its count), a filter row of section chips and a search field, then the list for the chosen tab.

**Articles tab.** A three-column grid of Article Cards.

**Papers tab.** A ruled list, newest first. Each row has the paper's number in `display` style and `red-text`, the section in `label` style, the title in `h3`, the authors in `caption` style, a short abstract in the serif, keyword chips, and a right-hand column with a status chip, date, version, word count, reviewer count, and Read and PDF links. Papers under review are listed too, with only the abstract public, so the pipeline is visible.

**Tabs and chips.** Tabs use `role="tablist"` and `aria-selected`; chips use `aria-pressed`. Selected tab or chip fills with `ink`. Focus shows a 4px `focus` outline. Switching tabs is instant.

**Rules.** The URL reflects the tab, section and search so every state can be shared. Search covers titles, ledes, bodies, glossary terms and citations. Both tabs share the same section chips and the same archive.

**Data.** The lists are queries on article and paper records; counts are computed. The preview uses placeholder titles and abstracts.
