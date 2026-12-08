import type { Metadata } from "next";
import { Suspense } from "react";
import { WritingIndex } from "../../../components/WritingIndex/WritingIndex";
import { getArticles, getPapers, getSections } from "../../../lib/content/repo";
import { getText } from "../../../lib/text/site-text";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("writing.title"), description: t("writing.lede") };
}

export default async function WritingPage() {
  const [t, articles, papers, sections] = await Promise.all([getText(), getArticles(), getPapers(), getSections()]);
  const labels = {
    tabsLabel: t("writing.tabsLabel"), articles: t("writing.articles"), papers: t("nav.papers"), all: t("writing.all"),
    searchLabel: t("writing.searchLabel"), searchPlaceholder: t("writing.searchPlaceholder"), filterLabel: t("writing.filterLabel"),
    resultsOne: t("writing.resultsOne", { n: "{n}" }), resultsMany: t("writing.resultsMany", { n: "{n}" }),
    noResults: t("writing.noResults"), clear: t("writing.clear"), minutes: t("meta.minutes", { n: "{n}" }), anonymous: t("credit.anonymous"),
    read: t("writing.read"), pdf: t("writing.pdf"), paperIn: t("writing.paperIn", { section: "{section}" }),
    submitted: t("writing.submitted", { date: "{date}" }), version: t("paper.version"), reviewersAssigned: t("writing.reviewersAssigned"),
    words: t("writing.words", { n: "{n}" }), reviewers: t("writing.reviewers", { n: "{n}" }),
    pipelineTitle: t("writing.pipelineTitle"), pipelineText: t("writing.pipelineText"), underReview: t("paper.step.underReview"), published: t("paper.step.published"),
    tag: { explainer: t("tag.explainer"), analysis: t("tag.analysis"), opinion: t("tag.opinion"), guide: t("tag.guide") },
  };
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)" }}>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", paddingTop: "var(--space-4)", marginBottom: "var(--space-5)", maxWidth: 820 }}>
        <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)" }}>{t("writing.title")}</h1>
        <p className="t-lede" style={{ marginTop: "var(--space-3)" }}>{t("writing.lede")}</p>
      </header>
      <Suspense fallback={null}>
        <WritingIndex articles={articles} papers={papers} sections={sections.map((s) => ({ slug: s.slug, name: s.name }))} labels={labels} />
      </Suspense>
    </div>
  );
}
