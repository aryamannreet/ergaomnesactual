import agreement from "../../content/institution/agreement.json";
import anonymity from "../../content/institution/anonymity.json";
import charter from "../../content/institution/charter.json";
import complaints from "../../content/institution/complaints.json";
import copyright from "../../content/institution/copyright.json";
import editorialCode from "../../content/institution/editorial-code.json";
import ethics from "../../content/institution/ethics.json";
import manifesto from "../../content/institution/manifesto.json";
import privacy from "../../content/institution/privacy.json";
import publication from "../../content/institution/publication.json";
import { appointments, collectionsFramework, institutionalIdentity, privacyAndTerms, recruitment } from "../../content/institution/frameworks";

/**
 * Institutional instruments (the founding documents, publishing standards and legal policies).
 *
 * Text is kept in src/content/institution. This register supplies stable
 * reference numbers, slugs, status, authority and version information.
 */

export type GroupKey = "founding" | "publishing" | "legal";
export const GROUPS: GroupKey[] = ["founding", "publishing", "legal"];

/** How far an instrument has got. Drives the notice shown on its page and the chip in the register. */
export type InstrumentStatus = "adopted" | "pending" | "pending-legal" | "draft-legal" | "in-preparation";

export type Item = { n?: string; text: string; sub?: string[] };
export type Block =
  | { k: "p"; text: string }
  | { k: "ol"; items: Item[] }
  | { k: "ul"; items: string[] }
  | { k: "h"; n?: string; text: string }
  | { k: "sign"; lines: string[] };
export type InstrumentArticle = { num?: string; title: string; blocks: Block[] };
export type InstrumentPart = { num?: string; title?: string; articles: InstrumentArticle[] };
export type InstrumentContent = { intro: Block[]; parts: InstrumentPart[] };

export type InstrumentMeta = {
  slug: string;
  ref: string;
  title: string;
  /** One plain line for cards and the page lede. Taken from the instrument's own statement of purpose. */
  summary: string;
  group: GroupKey;
  status: InstrumentStatus;
  revision: string;
  authority?: string;
  /** Only filled where the source states it. */
  licence?: string;
  effectiveDate?: string;
  publisher?: string;
  /** Closing adoption block, where the source has one. */
  adoption?: { by: string; date: string; revision: string };
  /** Slugs of instruments that sit next to this one. */
  related: string[];
  /** "numeral" shows a plain number or numeral per section; the default says "Article 7". */
  numbering?: "numeral";
  /** What the text before the first article is: a preamble, or the particulars (parties, work) of an agreement. */
  introKind?: "preamble" | "particulars";
  /** Set for the instrument whose pull quote is shown under the header. */
  quote?: { text: string; highlight: string };
};

export type Instrument = InstrumentMeta & { content: InstrumentContent };

const FOUNDER = "Office of the Founder";
const ADOPTION_DATE = "2026-12-10";

const META: InstrumentMeta[] = [
  {
    slug: "identity", ref: "EO–001", title: "Institutional Identity", group: "founding", status: "adopted", revision: "1.0", authority: FOUNDER,
    adoption: { by: FOUNDER, date: ADOPTION_DATE, revision: "1.0" }, effectiveDate: ADOPTION_DATE,
    summary: "The name, purpose and shared identity of Erga Omnes and its two branches.",
    related: ["manifesto", "charter", "collections-framework"],
  },
  {
    slug: "manifesto", ref: "EO–002", title: "Founding Manifesto", group: "founding", status: "adopted", revision: "1.0", authority: FOUNDER, licence: "CC BY-SA 4.0", numbering: "numeral",
    summary: "The philosophical foundations of Erga Omnes.",
    adoption: { by: FOUNDER, date: "To be recorded", revision: "1.0" },
    related: ["charter", "editorial-code"],
  },
  {
    slug: "charter", ref: "EO–003", title: "Institutional Charter", group: "founding", introKind: "preamble", status: "pending", revision: "0.2", authority: FOUNDER,
    summary: "The internal governance, distribution of authority and organisational framework of Erga Omnes.",
    related: ["manifesto", "editorial-code", "anonymity"],
  },
  {
    slug: "editorial-code", ref: "EO–004", title: "Editorial Code", group: "publishing", status: "pending", revision: "0.2", authority: FOUNDER,
    summary: "The principles and standards that govern how work is assessed, developed and published.",
    related: ["publication", "ethics", "charter"],
  },
  {
    slug: "publication", ref: "EO–005", title: "Publication Procedures", group: "publishing", status: "pending", revision: "0.2", authority: FOUNDER,
    summary: "How ideas become publications: submission, review, decision, production, correction and reconsideration.",
    related: ["editorial-code", "ethics", "complaints"],
  },
  {
    slug: "collections-framework", ref: "EO–006", title: "Collections Framework", group: "publishing", status: "adopted", revision: "1.0", authority: FOUNDER,
    adoption: { by: FOUNDER, date: ADOPTION_DATE, revision: "1.0" }, effectiveDate: ADOPTION_DATE,
    summary: "Composition, curatorial authority, credits and contributor permissions for thematic Collections.",
    related: ["identity", "publication", "copyright"],
  },
  {
    slug: "ethics", ref: "EO–007", title: "Research and Publication Ethics", group: "publishing", status: "pending", revision: "0.1", authority: FOUNDER,
    summary: "The ethical standards for intellectual production, research, authorship, editorial assessment and publication.",
    related: ["editorial-code", "publication", "complaints"],
  },
  {
    slug: "copyright", ref: "EO–008", title: "Copyright, Intellectual Property and Contributor Rights Policy", group: "legal", status: "pending-legal", revision: "0.2", authority: FOUNDER,
    summary: "Who owns what: copyright, publication licensing, authorial rights and the lawful use of third-party material.",
    related: ["agreement", "anonymity", "complaints"],
    quote: { text: "Erga Omnes owns its institutional identity. Contributors own their intellectual expression.", highlight: "Contributors own their intellectual expression." },
  },
  {
    slug: "agreement", ref: "EO–008–A", title: "Standard Contributor Agreement", group: "legal", introKind: "particulars", status: "draft-legal", revision: "0.2", numbering: "numeral",
    summary: "The agreement between Erga Omnes and each contributor, kept short enough to read before signing.",
    related: ["copyright", "anonymity"],
  },
  {
    slug: "privacy-and-terms", ref: "EO–010", title: "Privacy and Terms Framework", group: "legal", status: "pending-legal", revision: "0.1", authority: FOUNDER,
    summary: "The framework for the privacy, site-use and complaints instruments.",
    related: ["privacy", "complaints", "anonymity"],
  },
  {
    slug: "anonymity", ref: "EO–009", title: "Anonymity and Confidentiality Protocol", group: "legal", status: "pending-legal", revision: "0.1", authority: FOUNDER,
    summary: "How anonymous and pseudonymous participation, confidential information and authorised disclosure are handled.",
    related: ["privacy", "copyright", "charter"],
  },
  {
    slug: "privacy", ref: "EO–010–A", title: "Privacy Policy", group: "legal", status: "draft-legal", revision: "0.1", numbering: "numeral", effectiveDate: "[To be established]", publisher: "[Legal name and contact details]",
    summary: "How personal information is collected, processed, retained, protected and disclosed.",
    related: ["anonymity", "complaints"],
  },
  {
    slug: "complaints", ref: "EO–010–C", title: "Legal Complaints and Grievance Procedure", group: "legal", status: "pending-legal", revision: "0.1",
    summary: "How complaints about copyright, privacy, defamation, disclosure of identities and accuracy are received and decided.",
    related: ["privacy", "copyright", "publication"],
  },
  {
    slug: "appointments", ref: "EO–011", title: "Appointments and Recognition", group: "founding", status: "pending", revision: "0.1", authority: FOUNDER,
    summary: "Appointment records, institutional responsibilities and public recognition.",
    related: ["charter", "recruitment"],
  },
  {
    slug: "recruitment", ref: "EO–012", title: "Recruitment and Outreach", group: "founding", status: "pending", revision: "0.1", authority: FOUNDER,
    summary: "Open opportunities, selection criteria and participation.",
    related: ["manifesto", "appointments"],
  },
];

const CONTENT: Record<string, InstrumentContent> = {
  manifesto, charter, "editorial-code": editorialCode, publication, ethics, copyright, agreement, anonymity, privacy, complaints,
  identity: institutionalIdentity, "collections-framework": collectionsFramework, "privacy-and-terms": privacyAndTerms, appointments, recruitment,
} as Record<string, InstrumentContent>;

export const INSTRUMENTS: Instrument[] = META.map((m) => ({ ...m, content: CONTENT[m.slug] }));

export function getInstrument(slug: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.slug === slug);
}

export const isGroupKey = (s: string): s is GroupKey => (GROUPS as string[]).includes(s);

export function instrumentsIn(group: GroupKey): Instrument[] {
  return INSTRUMENTS.filter((i) => i.group === group);
}

/** Neighbours inside the same group, for the previous / next links. */
export function neighbours(slug: string): { prev?: Instrument; next?: Instrument } {
  const me = getInstrument(slug);
  if (!me) return {};
  const list = instrumentsIn(me.group);
  const at = list.findIndex((i) => i.slug === slug);
  return { prev: list[at - 1], next: list[at + 1] };
}

/**
 * The twelve numbered instruments the institution says it maintains. Rows without a `slug` are not published yet and are
 * shown as "in preparation" so the register never claims more than exists.
 */
export type RegisterRow = { ref: string; title: string; slug?: string; indent?: boolean; /** A parent row that only groups the rows beneath it. */ heading?: boolean };
export const REGISTER: RegisterRow[] = [
  { ref: "EO–001", title: "Institutional Identity", slug: "identity" },
  { ref: "EO–002", title: "Founding Manifesto", slug: "manifesto" },
  { ref: "EO–003", title: "Institutional Charter", slug: "charter" },
  { ref: "EO–004", title: "Editorial Code", slug: "editorial-code" },
  { ref: "EO–005", title: "Publication Procedures", slug: "publication" },
  { ref: "EO–006", title: "Collections Framework", slug: "collections-framework" },
  { ref: "EO–007", title: "Research and Publication Ethics", slug: "ethics" },
  { ref: "EO–008", title: "Copyright and Contributor Rights", slug: "copyright" },
  { ref: "EO–008–A", title: "Standard Contributor Agreement", slug: "agreement", indent: true },
  { ref: "EO–009", title: "Anonymity and Confidentiality", slug: "anonymity" },
  { ref: "EO–010", title: "Privacy and Terms Framework", slug: "privacy-and-terms" },
  { ref: "EO–010–A", title: "Privacy Policy", slug: "privacy", indent: true },
  { ref: "EO–010–C", title: "Legal Complaints and Grievance Procedure", slug: "complaints", indent: true },
  { ref: "—", title: "Terms of Use", indent: true },
  { ref: "EO–011", title: "Appointments and Recognition", slug: "appointments" },
  { ref: "EO–012", title: "Recruitment and Outreach", slug: "recruitment" },
];

export const instrumentHref = (slug: string) => `/institution/${slug}`;
export const groupHref = (g: GroupKey) => `/institution/${g}`;

/** Numbered instruments (EO-001 to EO-012) that are published, out of all of them. Sub-instruments and terms rows are not counted. */
export function registerCounts(): { published: number; total: number } {
  const main = REGISTER.filter((r) => !r.indent);
  return { published: main.filter((r) => r.slug).length, total: main.length };
}
