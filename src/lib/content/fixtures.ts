/**
 * SAMPLE DATA. Every record here is fake and says so. Nothing is a real person, case or law.
 * Used (a) in local development when no CMS is configured, and (b) to build seed/sample.ndjson
 * for a throwaway Sanity dataset. It is never served in production without a CMS (see source.ts).
 */
export type Doc = { _id: string; _type: string; [k: string]: unknown };

type Part = string | { text: string; term?: string; cite?: string; strong?: boolean; em?: boolean };
let k = 0;
const key = () => `k${++k}`;

/** Build a Portable Text block from text parts. Glossed terms and citations become markDefs. */
function block(style: string, ...parts: Part[]) {
  const markDefs: unknown[] = [];
  const children: { _key: string; _type: "span"; text: string; marks: string[] }[] = [];
  for (const part of parts) {
    const p = typeof part === "string" ? { text: part } : part;
    // A citation written as { text: "[cite]", cite } annotates the words just before it, like an editor would in the Studio.
    if (p.cite && p.text === "[cite]" && children.length) {
      const kk = key();
      markDefs.push({ _key: kk, _type: "citationRef", citation: { _type: "reference", _ref: p.cite } });
      children[children.length - 1].marks.push(kk);
      continue;
    }
    const marks: string[] = [];
    if (p.term) { const kk = key(); markDefs.push({ _key: kk, _type: "glossedTerm", term: { _type: "reference", _ref: p.term } }); marks.push(kk); }
    if (p.cite) { const kk = key(); markDefs.push({ _key: kk, _type: "citationRef", citation: { _type: "reference", _ref: p.cite } }); marks.push(kk); }
    if (p.strong) marks.push("strong");
    if (p.em) marks.push("em");
    children.push({ _key: key(), _type: "span", text: p.text, marks });
  }
  return { _key: key(), _type: "block", style, children, markDefs };
}
const P = (...parts: Part[]) => block("normal", ...parts);
const H2 = (t: string) => block("h2", t);
const H3 = (t: string) => block("h3", t);
const LIPSUM = "This is sample text written only to test the layout. It says nothing about any real law, court or person.";

const ref = (id: string) => ({ _type: "reference", _ref: id });
const sampleImage = (alt: string, treatment = "mono") => ({ sampleUrl: "/sample/placeholder.svg", alt, credit: "Sample illustration (fake)", treatment });

export const SAMPLE_SECTIONS: Doc[] = [
  { _id: "sample-sec-law", _type: "section", name: "International law", slug: { current: "international-law" }, description: "Sample section.", order: 1 },
  { _id: "sample-sec-phil", _type: "section", name: "Legal philosophy", slug: { current: "legal-philosophy" }, description: "Sample section.", order: 2 },
  { _id: "sample-sec-pol", _type: "section", name: "Politics and activism", slug: { current: "politics-activism" }, description: "Sample section.", order: 3 },
];

const consent = { name: true, bio: true, photo: true, date: "2026-01-01" };
const person = (id: string, displayName: string, slug: string, tier: string, role: string, bio: string, extra: Record<string, unknown> = {}): Doc => ({
  _id: id, _type: "person", displayName, slug: { current: slug }, kind: "real", tier, role, bio, active: true, consent, sortOrder: 100, ...extra,
});

export const SAMPLE_PEOPLE: Doc[] = [
  person("sample-p-jane", "Jane Sample", "jane-sample", "core", "Editor-in-Chief (sample)", "Fake profile for layout testing. Studies nothing and writes about imaginary courts. No real link to any subject.", { sortOrder: 1, photo: sampleImage("Sample portrait placeholder") }),
  person("sample-p-sam", "Sam Placeholder", "sam-placeholder", "core", "Managing Editor (sample)", "Fake profile for layout testing. Writes sample papers about imaginary treaties.", { sortOrder: 2 }),
  person("sample-p-pat", "Pat Fakename", "pat-fakename", "core", "Fact-check and Legal Review Lead (sample)", "Fake profile for layout testing. Checks sample sources that do not exist.", { sortOrder: 3 }),
  person("sample-p-alex", "Alex Example", "alex-example", "editor", "International law editor (sample)", "Fake editor profile.", { sortOrder: 4, section: ref("sample-sec-law") }),
  person("sample-p-riley", "Riley Testcase", "riley-testcase", "editor", "Philosophy editor (sample)", "Fake editor profile.", { sortOrder: 5, section: ref("sample-sec-phil") }),
  person("sample-p-morgan", "Morgan Dummy", "morgan-dummy", "editor", "Politics editor (sample)", "Fake editor profile.", { sortOrder: 6, section: ref("sample-sec-pol") }),
  person("sample-p-quinn", "Quinn Mockup", "quinn-mockup", "editor", "Design lead (sample)", "Fake design lead profile.", { sortOrder: 7 }),
  person("sample-p-fiona", "Fiona Imaginary", "fiona-imaginary", "adviser", "Adviser, Sample University (fictional)", "Fake adviser profile.", { sortOrder: 8 }),
  person("sample-p-casey", "Casey Lorem", "casey-lorem", "contributor", "Contributor", "Fake contributor who writes sample guides.", { sortOrder: 20, section: ref("sample-sec-pol") }),
  person("sample-p-placard", "The Placard", "the-placard", "contributor", "Contributor", "A fake pen name for layout testing. It has its own author page and no link to any real person.", { kind: "pen", sortOrder: 21, section: ref("sample-sec-phil") }),
];

export const SAMPLE_GLOSSARY: Doc[] = [
  { _id: "sample-g-1", _type: "glossaryTerm", term: "Sample obligation", slug: { current: "sample-obligation" }, definition: "Placeholder definition used to test the margin note. It is not legal information.", source: "Sample source (fake)" },
  { _id: "sample-g-2", _type: "glossaryTerm", term: "Imaginary jurisdiction", slug: { current: "imaginary-jurisdiction" }, definition: "A made-up term for layout testing. A real definition would be written and checked by an editor.", source: "Sample source (fake)" },
  { _id: "sample-g-3", _type: "glossaryTerm", term: "Dummy resolution", slug: { current: "dummy-resolution" }, definition: "Another placeholder entry so the glossary page has more than two lines.", source: "Sample source (fake)" },
];

export const SAMPLE_CITATIONS: Doc[] = [
  { _id: "sample-c-1", _type: "citation", type: "treaty", source: "Treaty on Imaginary Seas (fictional), art. 1", pinpoint: "art. 1", url: "https://example.org/fictional-treaty", accessDate: "2026-11-02" },
  { _id: "sample-c-2", _type: "citation", type: "court", source: "Fictional Court v. Placeholder State (sample case)", pinpoint: "para. 12", archivedUrl: "https://example.org/archive/sample-case", accessDate: "2026-11-02" },
  { _id: "sample-c-3", _type: "citation", type: "resolution", source: "Dummy Assembly Resolution 0/0 (fictional)", notAvailableOnline: true, accessDate: "2026-11-03" },
  { _id: "sample-c-4", _type: "citation", type: "article", source: "Sample, J., 'A paper that does not exist' (fictional journal)", url: "https://example.org/sample-article", accessDate: "2026-11-04" },
];

const body1 = [
  P("SAMPLE TEXT. ", LIPSUM),
  P("A court that does not exist ordered a ", { text: "sample obligation", term: "sample-g-1" }, " on a state that does not exist.", { text: "[cite]", cite: "sample-c-1" }, " The order is fictional, as is everything in this paragraph."),
  H2("What the order says"),
  P("The fictional order has two parts. The first is about an ", { text: "imaginary jurisdiction", term: "sample-g-2" }, ". The second part repeats the first so the page has enough text to show the margin column.", { text: "[cite]", cite: "sample-c-2" }),
  { _key: key(), _type: "pullQuote", quote: "A layout is only a promise that the words will fit.", highlight: "the words will fit", attribution: "Sample attribution" },
  P("Further text for the reading column. ", LIPSUM, { text: "[cite]", cite: "sample-c-3" }),
  H2("What it leaves open"),
  P("A second ", { text: "sample obligation", term: "sample-g-1" }, " appears here to show that a term keeps its letter. A ", { text: "dummy resolution", term: "sample-g-3" }, " gets the next letter.", { text: "[cite]", cite: "sample-c-1" }),
  { _key: key(), _type: "bodyTable", caption: "Sample table", rows: [{ cells: ["Column A", "Column B"] }, { cells: ["Fake one", "Fake two"] }] },
  H3("A smaller heading"),
  P(LIPSUM),
];
const body2 = [P("SAMPLE TEXT. ", LIPSUM), H2("The four parts"), P("A ", { text: "dummy resolution", term: "sample-g-3" }, " has parts too.", { text: "[cite]", cite: "sample-c-3" }), P(LIPSUM)];
const body3 = [P("SAMPLE TEXT. ", LIPSUM), H2("A placeholder duty"), P("Whether a ", { text: "sample obligation", term: "sample-g-1" }, " is owed to everyone is not a real question here."), P(LIPSUM)];
const body4 = [P("SAMPLE TEXT. ", LIPSUM), H2("Step one"), P(LIPSUM), H2("Step two"), P(LIPSUM, { text: "[cite]", cite: "sample-c-4" })];
const body5 = [P("SAMPLE TEXT. ", LIPSUM), P(LIPSUM)];

const art = (n: number, over: Record<string, unknown>): Doc => ({ _id: `sample-a-${n}`, _type: "article", status: "published", commentsOpen: false, ...over });

export const SAMPLE_ARTICLES: Doc[] = [
  art(1, {
    title: "SAMPLE: What the (fictional) court actually ordered", slug: { current: "sample-what-the-court-ordered" }, label: "analysis", section: ref("sample-sec-law"),
    lede: "A plain reading of the operative paragraphs of an imaginary order, and what they leave open. Sample text only.",
    publishedAt: "2026-12-08T09:00:00Z", featured: true, heroImage: sampleImage("A sample illustration of a columned building", "red"),
    bylines: [{ _key: "b1", creditMode: "real", person: ref("sample-p-jane"), role: "Author" }], body: body1, citations: [ref("sample-c-4")],
    disclosure: "The author is a fictional member of a fictional student society mentioned in this fictional piece.",
    checklist: { factCheckedAt: "2026-12-06", secondReader: ref("sample-p-pat") },
  }),
  art(2, {
    title: "SAMPLE: Reading a (fictional) UN resolution", slug: { current: "sample-reading-a-resolution" }, label: "explainer", section: ref("sample-sec-law"),
    lede: "The four parts every dummy resolution has, and where the force hides. Sample text only.",
    publishedAt: "2026-12-01T09:00:00Z", heroImage: sampleImage("A sample illustration of a columned building"),
    bylines: [{ _key: "b1", creditMode: "anonymous", person: ref("sample-p-jane") /* ignored on purpose: tests the guard */ }], body: body2, nothingToDisclose: true,
  }),
  art(3, {
    title: "SAMPLE: Is a placeholder duty owed to everyone?", slug: { current: "sample-placeholder-duty" }, label: "opinion", section: ref("sample-sec-phil"),
    lede: "An opinion piece under a pen name, for layout testing.", publishedAt: "2026-11-24T09:00:00Z", heroImage: sampleImage("A sample illustration of a columned building", "mark"),
    bylines: [{ _key: "b1", creditMode: "pen", person: ref("sample-p-placard"), role: "Author" }], body: body3, nothingToDisclose: true,
  }),
  art(4, {
    title: "SAMPLE: A guide to filing a (fictional) petition", slug: { current: "sample-guide-petition" }, label: "guide", section: ref("sample-sec-pol"),
    lede: "Two imaginary steps, for layout testing.", publishedAt: "2026-11-17T09:00:00Z", featured: true,
    bylines: [{ _key: "b1", creditMode: "real", person: ref("sample-p-casey"), role: "Author" }], body: body4, nothingToDisclose: true,
  }),
  art(5, {
    title: "SAMPLE: A short note on sample treaties", slug: { current: "sample-short-note" }, label: "explainer", section: ref("sample-sec-law"),
    lede: "A very short piece with two credits.", publishedAt: "2026-11-10T09:00:00Z", heroImage: sampleImage("A sample illustration of a columned building", "halftone"),
    bylines: [{ _key: "b1", creditMode: "real", person: ref("sample-p-casey") }, { _key: "b2", creditMode: "pen", person: ref("sample-p-placard") }], body: body5, nothingToDisclose: true,
  }),
];

export const SAMPLE_NOTICES: Doc[] = [
  { _id: "sample-n-1", _type: "notice", kind: "correction", target: ref("sample-a-1"), date: "2026-12-08", text: "An earlier version cited the wrong article of the fictional treaty. It is article 1. The text has been corrected. (Sample correction.)", showAtTop: true },
  { _id: "sample-n-2", _type: "notice", kind: "editors-note", target: ref("sample-a-1"), date: "2026-12-07", text: "We added a paragraph about the second part after readers asked. (Sample note.)", showAtTop: false },
];

const paperBody = [P("SAMPLE TEXT. ", LIPSUM), H2("Introduction"), P("The ", { text: "sample obligation", term: "sample-g-1" }, " is introduced.", { text: "[cite]", cite: "sample-c-1" }), H2("Analysis"), P(LIPSUM, { text: "[cite]", cite: "sample-c-4" }), H2("Conclusion"), P(LIPSUM)];

export const SAMPLE_PAPERS: Doc[] = [
  {
    _id: "sample-pa-1", _type: "paper", title: "SAMPLE PAPER: Layout testing for obligations owed to all", slug: { current: "sample-paper-layout" }, status: "published", section: ref("sample-sec-law"),
    bylines: [{ _key: "b1", creditMode: "real", person: ref("sample-p-sam") }, { _key: "b2", creditMode: "pen", person: ref("sample-p-placard") }],
    abstract: "This is a sample abstract. It describes a paper that does not exist, so the page can show how an abstract, keywords, a status trail and a record table fit together. Nothing here is research.",
    keywords: ["sample", "layout", "fictional"], body: paperBody, publishedAt: "2026-11-30T09:00:00Z", submittedAt: "2026-09-15",
    statusTrail: [{ step: "submitted", date: "2026-09-15" }, { step: "under-review", date: "2026-10-05", note: "Two sample reviewers." }, { step: "revised", date: "2026-11-12" }, { step: "published", date: "2026-11-30" }],
    versions: [{ number: 2, date: "2026-11-30", changeNote: "Sample change: tightened the introduction." }, { number: 1, date: "2026-11-30", changeNote: "First published version." }],
    licence: "Author keeps copyright; non-exclusive licence (sample).", doi: undefined,
  },
  {
    _id: "sample-pa-2", _type: "paper", title: "SAMPLE PAPER: A second imaginary paper, still under review", slug: { current: "sample-paper-under-review" }, status: "in-edit", publicPipeline: true, section: ref("sample-sec-phil"),
    bylines: [{ _key: "b1", creditMode: "anonymous" }], abstract: "A sample abstract for a paper that is under review. Only the abstract and status trail are public at this stage.",
    keywords: ["sample", "pipeline"], body: paperBody, submittedAt: "2026-11-20",
    statusTrail: [{ step: "submitted", date: "2026-11-20" }, { step: "under-review", date: "2026-12-02" }],
  },
];

export const SAMPLE_REVIEWS: Doc[] = [
  { _id: "sample-r-1", _type: "review", paper: ref("sample-pa-1"), reviewerName: "Sample Reviewer One", status: "submitted", creditReviewer: true, publishComments: true, comments: "Sample published comment: clear structure, fictional content." },
  { _id: "sample-r-2", _type: "review", paper: ref("sample-pa-1"), reviewerPerson: ref("sample-p-fiona"), status: "submitted", creditReviewer: true, publishComments: false, comments: "INTERNAL SAMPLE COMMENT THAT MUST NOT APPEAR ON THE SITE." },
];

const blocks = (...b: Record<string, unknown>[]) => b.map((x) => ({ _key: key(), ...x }));
export const SAMPLE_PAGES: Doc[] = [
  {
    _id: "sample-page-terms", _type: "page", title: "Terms (placeholder)", slug: { current: "terms" }, status: "published", themeOverride: "none", lastUpdatedDate: "2026-12-08",
    blocks: blocks(
      { _type: "noticeBlock", kind: "disclaimer", text: "NEEDS LEGAL REVIEW. This page is a placeholder. A qualified person must write or review the real terms before launch." },
      { _type: "richText", body: [H2("Placeholder heading"), P(LIPSUM)] },
    ),
  },
  {
    _id: "sample-page-blocks", _type: "page", title: "Sample page with every block", slug: { current: "sample-blocks" }, status: "published", themeOverride: "none", lastUpdatedDate: "2026-12-08",
    blocks: blocks(
      { _type: "hero", eyebrow: "Sample page", heading: "A page built from blocks", lede: "Every block type on one page, with fake content.", label: "Read the writing", href: "/writing" },
      { _type: "richText", body: [H2("Rich text"), P(LIPSUM)] },
      { _type: "pullQuote", quote: "Blocks are only a promise that pages can change.", highlight: "pages can change", attribution: "Sample" },
      { _type: "columns", heading: "Two columns", left: [P("Left column. ", LIPSUM)], right: [P("Right column. ", LIPSUM)] },
      { _type: "faq", heading: "Questions", items: [{ _key: "q1", question: "Is this real?", answer: [P("No. It is sample text.")] }, { _key: "q2", question: "Can I change it?", answer: [P("Yes, in the admin panel.")] }] },
      { _type: "teamList", heading: "The team", tiers: ["core", "editor"] },
      { _type: "articleList", heading: "Latest", mode: "latest", count: 3 },
      { _type: "galleryStrip", heading: "Gallery", count: 4 },
      { _type: "tableBlock", caption: "Sample table", header: ["Column A", "Column B"], rows: [{ cells: ["One", "Two"] }, { cells: ["Three", "Four"] }] },
      { _type: "embed", embedUrl: "https://www.youtube-nocookie.com/embed/sample", embedTitle: "Sample embed (fake video id)", caption: "Sample embed" },
      { _type: "noticeBlock", kind: "editors-note", date: "2026-12-08", text: "A sample editor's note." },
      { _type: "divider", label: "Sample divider" },
      { _type: "callToAction", heading: "Write for us", text: "A sample call to action.", label: "Pitch a piece", href: "/write-for-us" },
      { _type: "newsletter", heading: "Subscribe", text: "A sample newsletter block.", label: "Subscribe" },
    ),
  },
];

export const SAMPLE_GALLERY: Doc[] = [
  { _id: "sample-gal-1", _type: "galleryItem", status: "published", title: "Sample gallery item one", credit: "Sample credit (fake)", form: "photography", place: "Sample city", licence: "Sample licence (fake)", verificationNote: "Sample note", secondReader: "sample", consent: { atRiskReviewed: true }, caption: "A placeholder image for the gallery strip.", date: "2026-11-01", file: sampleImage("A sample illustration of a columned building", "halftone"), takedownHold: false },
  { _id: "sample-gal-2", _type: "galleryItem", status: "published", title: "Sample gallery item two", credit: "Anonymous, at their request (sample)", form: "poster", place: "Sample town", licence: "Sample licence (fake)", verificationNote: "Sample note", secondReader: "sample", consent: { atRiskReviewed: true }, caption: "A second placeholder image.", date: "2026-10-01", file: sampleImage("A sample illustration of a columned building", "mono"), takedownHold: false },
];

export const SAMPLE_TOPICS: Doc[] = [
  { _id: "sample-topic-1", _type: "wantedTopic", title: "Sample topic: what is jus cogens? (fake)", section: { _ref: "sample-sec-law" }, length: "800 words", deadline: "2027-02-01", active: true },
  { _id: "sample-topic-2", _type: "wantedTopic", title: "Sample topic: the ethics of civil disobedience (fake)", section: { _ref: "sample-sec-phil" }, length: "1,000 words", deadline: "2027-03-01", active: true },
];

export const SAMPLE_DOCS: Doc[] = [
  ...SAMPLE_SECTIONS, ...SAMPLE_PEOPLE, ...SAMPLE_GLOSSARY, ...SAMPLE_CITATIONS, ...SAMPLE_ARTICLES, ...SAMPLE_NOTICES,
  ...SAMPLE_PAPERS, ...SAMPLE_REVIEWS, ...SAMPLE_PAGES, ...SAMPLE_GALLERY, ...SAMPLE_TOPICS,
];
