/**
 * The ten-section About page, based on the founder's original copy.
 */
export type AboutLink = { label: string; href: string };
export type AboutCard = { title: string; tagline?: string; text: string };

export type AboutSection = {
  n: string;
  id: string;
  title: string;
  /** Opening line set large, before the paragraphs. */
  lead?: string;
  /** Short stacked lines set as a list (the four kinds of access). */
  stack?: string[];
  /** Where the stack sits among the paragraphs (0 = straight after the lead). */
  stackAt?: number;
  paragraphs: string[];
  cards?: AboutCard[];
  links?: AboutLink[];
};

export const ABOUT_HERO = {
  line1: "Thought belongs to no one.",
  line2: "Towards all.",
  lede: "An independent artistic, intellectual and publishing project initiated by Aryamann Reet.",
};

export const ABOUT_SECTIONS: AboutSection[] = [
  {
    n: "01", id: "institution", title: "The Institution",
    paragraphs: [
      "Erga Omnes is an independent, multidisciplinary artistic, intellectual and publishing project initiated by Aryamann Reet. It starts from a simple proposition. The capacity to contribute to public thought should not depend upon institutional affiliation, geographical origin, professional standing or ideological conformity.",
      "Originals is the founder’s artistic and intellectual practice. Through writing, research, photography, film, sound, visual art and experimental forms, it follows ideas across disciplines and mediums.",
      "Publications is an open editorial platform for independent writers, researchers, thinkers and artists. Contributors retain their individual identities, intellectual independence and ownership of their work.",
      "The branches can converge in thematic Collections, where original work and independent contributions meet around a shared premise. The distinction between them is one of creative and editorial function.",
      "Our name derives from the Latin expression erga omnes, meaning towards all. In international law, the expression describes obligations owed to the international community as a whole. We draw upon its broader philosophical implication — that certain commitments extend beyond particular relationships, interests and boundaries.",
      "We are neither confined to a single discipline nor established in service of a prescribed ideology. We exist at the intersection of research, journalism, philosophy, science, politics, art, culture and the innumerable forms through which human beings attempt to understand their world.",
      "Erga Omnes has an individual origin and a public purpose. It is a place where ideas are examined, developed, challenged and brought into conversation.",
    ],
  },
  {
    n: "02", id: "why", title: "Why We Exist",
    lead: "Intellectual participation is frequently conditioned upon access.",
    stack: ["Access to institutions.", "Access to credentials.", "Access to audiences.", "Access to the mechanisms through which ideas acquire legitimacy."],
    paragraphs: [
      "Yet an idea does not become significant merely because it originates from an established institution, nor does it become insignificant because its author remains unknown.",
      "Erga Omnes was founded to create a space in which intellectual contribution is considered on its own merits.",
      "We seek to accommodate the established researcher and the first-time writer, the specialist and the independent thinker, the recognised artist and the anonymous contributor.",
      "Our purpose is not to eliminate the standards through which intellectual work is assessed. It is to ensure that those standards concern the work itself.",
    ],
    links: [{ label: "Read our Founding Manifesto — EO–002", href: "/institution/manifesto" }],
  },
  {
    n: "03", id: "publish", title: "What We Publish",
    paragraphs: [],
    cards: [
      { title: "Originals", tagline: "Ideas given form.", text: "Founder-led work in writing, research, photography, film, sound, visual art, design and experimental digital forms, including collaborations." },
      { title: "Publications", tagline: "Ideas in circulation.", text: "Articles, papers, criticism and creative contributions developed under the editorial framework, including founder-authored work when it is assigned to Publications." },
      { title: "Collections", tagline: "Thought in conversation.", text: "Thematic bodies of work drawn from Originals, Publications or both. They can make room for several mediums and develop after their first release." },
    ],
    links: [{ label: "Explore Originals", href: "/originals" }, { label: "Explore Publications", href: "/publications" }, { label: "Explore Collections", href: "/collections" }],
  },
  {
    n: "04", id: "principles", title: "Our Principles",
    paragraphs: [],
    cards: [
      { title: "Intellectual Universality", text: "No discipline, geography, institution or generation possesses exclusive authority over intellectual inquiry." },
      { title: "Editorial Independence", text: "Our editorial determinations shall remain independent of political allegiance, commercial influence and external institutional pressure." },
      { title: "Intellectual Pluralism", text: "We recognise disagreement as a necessary condition of meaningful public discourse. Contributors may advocate competing, contradictory and unconventional positions." },
      { title: "Originality", text: "We value intellectual contribution over repetition. An unfamiliar question may be as significant as an unfamiliar answer." },
      { title: "Rigour", text: "Freedom of expression does not extinguish responsibility towards evidence, accuracy and intellectual honesty." },
      { title: "Accessibility", text: "Intellectual excellence should not require institutional privilege. We seek to make participation accessible without compromising substantive standards." },
      { title: "Freedom of Identity", text: "An individual's capacity to contribute should not invariably depend upon their willingness or ability to disclose their identity." },
      { title: "Intellectual Development", text: "We recognise the distinction between an imperfect manuscript and an insignificant idea. Where possible, we seek to develop promising work rather than merely determine its acceptability." },
    ],
  },
  {
    n: "05", id: "open", title: "An Open Institution",
    lead: "We believe that an institution concerned with the examination of ideas must itself remain open to examination.",
    paragraphs: [
      "Transparency is not an accessory to our institutional identity. It is one of its foundations.",
      "Our founding principles, governance arrangements, editorial standards, publication procedures, ethical commitments and intellectual property policies are documented through a series of identifiable institutional instruments.",
      "These instruments establish not only what Erga Omnes seeks to accomplish, but also how it seeks to accomplish it.",
      "We aim to make our governing framework publicly accessible, identify substantive amendments, explain our editorial procedures and maintain mechanisms through which institutional decisions and published material may be questioned.",
      "We recognise that transparency does not require the indiscriminate disclosure of confidential information. Contributor identities, unpublished manuscripts, protected correspondence and sensitive research materials remain subject to appropriate safeguards.",
      "An open institution must be accountable without compromising the individuals who participate in it.",
    ],
    links: [{ label: "Explore our Institutional Documents", href: "/institution" }],
  },
  {
    n: "06", id: "independence", title: "Independence and Disagreement",
    paragraphs: [
      "Erga Omnes does not require its contributors to subscribe to a common political, philosophical or ideological position.",
      "We welcome opinion, advocacy, criticism and disagreement across perspectives, subject to common editorial, ethical and legal standards.",
      "The publication of a contribution does not independently constitute institutional endorsement.",
      "Our independence does not arise from the absence of disagreement. It arises from our commitment to accommodate disagreement without subordinating editorial judgement to ideological conformity.",
    ],
  },
  {
    n: "07", id: "ownership", title: "Ownership and Participation",
    lead: "Intellectual contribution should not require the unnecessary surrender of intellectual ownership.",
    paragraphs: [
      "Contributors ordinarily retain copyright in their work. We favour Creative Commons licensing to facilitate the responsible circulation, discussion and development of published material.",
      "We welcome named, pseudonymous and confidential participation, subject to appropriate verification and safeguards.",
      "We do not charge contributors for ordinary submission, review or publication.",
      "Our objective is to create an institution in which participation is determined by the substance of one's contribution rather than the ability to purchase visibility.",
    ],
    links: [{ label: "Read our Copyright and Contributor Rights Policy — EO–008", href: "/institution/copyright" }],
  },
  {
    n: "08", id: "people", title: "The People Behind Erga Omnes",
    paragraphs: [
      "Aryamann Reet founded Erga Omnes and directs Originals. Editorial responsibilities for independent contributions belong to Publications under the institutional framework.",
      "We recognise that the production of intellectual work extends beyond authorship alone. Editors, reviewers, researchers, designers and institutional collaborators contribute to the conditions through which ideas become accessible to others.",
      "Their contributions deserve meaningful responsibility, appropriate recognition and an enduring place within our institutional record.",
    ],
    links: [{ label: "Publications editorial team", href: "/publications/team" }],
  },
  {
    n: "09", id: "framework", title: "Our Institutional Framework",
    paragraphs: [
      "The foundations of Erga Omnes are established through twelve institutional instruments addressing our identity, philosophy, governance, editorial procedures, ethical standards, contributor rights and institutional development.",
      "We maintain these documents as an evolving record of our commitments.",
      "Our policies are not intended to remain static. They shall develop through experience, reflection and the identification of institutional shortcomings.",
      "Where substantive changes occur, we seek to make those changes identifiable and accessible.",
    ],
    links: [
      { label: "View the Founding Compendium", href: "/institution/founding" },
      { label: "View the Institutional Register", href: "/institution#register" },
    ],
  },
  {
    n: "10", id: "invitation", title: "An Invitation",
    lead: "Erga Omnes remains an institution in formation.",
    stack: ["You need not possess an established audience.", "You need not belong to an academic institution.", "You need not agree with us."],
    stackAt: 1,
    paragraphs: [
      "We invite those who wish to investigate, question, create, disagree and contribute.",
      "You need only bring something worth thinking about.",
    ],
    links: [
      { label: "Contribute to Publications", href: "/publications/contribute" },
      { label: "Explore Publications", href: "/publications" },
    ],
  },
];
