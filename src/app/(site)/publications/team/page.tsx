import type { Metadata } from "next";
import { InstrumentLinks } from "../../../../components/Institution/InstrumentLinks";
import { NewsletterBlock } from "../../../../components/NewsletterBlock/NewsletterBlock";
import { TeamPage } from "../../../../components/TeamPage/TeamPage";
import { Tag } from "../../../../components/Tag/Tag";
import { getContributors, getPeople } from "../../../../lib/content/repo";
import { getText } from "../../../../lib/text/site-text";
import { FOUNDER_AUTHOR_ID } from "../../../../lib/content/branch";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("team.title"), description: t("team.lede"), alternates: { canonical: "/publications/team" } };
}

export default async function Team() {
  const [t, people, { rows, hasAnonymous }] = await Promise.all([getText(), getPeople(), getContributors("publications")]);
  const tier = (k: string) => people.filter((p) => p.editorialTeam && p._id !== FOUNDER_AUTHOR_ID && p.role && p.tier === k).sort((a, b) => a.sortOrder - b.sortOrder);
  const labels = {
    founding: t("team.founding"), editors: t("team.editors"), advisers: t("team.advisers"), contributors: t("team.contributors"),
    people: t("team.people", { n: "{n}" }), shown: t("team.shown", { n: "{n}" }), all: t("writing.all"), filter: t("team.filter"),
    name: t("team.name"), section: t("team.section"), pieces: t("team.pieces", { n: "{n}" }), piecesOne: t("team.piecesOne", { n: "{n}" }), piecesHeader: t("team.piecesHeader"),
    latest: t("team.latest"), footnote: t("team.footnote"), allPieces: t("author.allPieces"), anonymousNote: hasAnonymous ? t("team.anonymousNote") : "", none: t("team.none"),
  };
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)" }}>
      <Tag kind="guide">{t("team.tag")}</Tag>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", marginTop: "var(--space-3)", paddingTop: "var(--space-4)", marginBottom: "var(--space-6)" }}>
        <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)", maxWidth: 900, marginBottom: "var(--space-3)" }}>{t("team.title")}</h1>
        <p className="t-lede" style={{ maxWidth: 720 }}>{t("team.lede")}</p>
      </header>
      <div style={{ marginBottom: "var(--space-5)" }}>
        <InstrumentLinks slugs={["charter"]} heading={t("institution.links.team.heading")} text={t("institution.links.team.text")} />
      </div>
      <TeamPage
        core={tier("core")} editors={tier("editor")} advisers={tier("adviser")} contributors={rows} labels={labels}
        joinSlot={<NewsletterBlock heading={t("team.joinHeading")} text={t("team.joinText")} label={t("team.joinAction")} href="/publications/contribute" />}
      />
    </div>
  );
}
