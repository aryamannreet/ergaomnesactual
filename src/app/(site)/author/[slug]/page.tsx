import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "../../../../components/ArticleCard/ArticleCard";
import { cardLabels, bioLabels } from "../../../../components/ArticlePage/ArticlePage";
import { AuthorBio } from "../../../../components/AuthorBio/AuthorBio";
import { getAuthor, getPeople } from "../../../../lib/content/repo";
import { formatDate } from "../../../../lib/format";
import { getText } from "../../../../lib/text/site-text";
import Link from "next/link";
import { WorkRows } from "../../../../components/Branch/Directory";
import { BRANCH_LABEL } from "../../../../lib/content/branch";
import { getCreativeWorks } from "../../../../lib/content/works";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPeople()).filter((p) => p.slug).map((p) => ({ slug: p.slug! }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAuthor((await params).slug);
  return a ? { title: a.person.displayName, description: a.person.bio, alternates: { canonical: `/author/${a.person.slug}` } } : {};
}

export default async function Author({ params }: Props) {
  const { slug } = await params;
  const [a, works] = await Promise.all([getAuthor(slug), getCreativeWorks()]);
  if (!a) notFound();
  const t = await getText();
  const creative = works.filter((work) => work.credits.some((credit) => credit.kind === "person" && credit.person.slug === slug));
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)" }}>
      <AuthorBio pageTitle credit={{ kind: "person", person: a.person, mode: a.person.kind }} labels={{ ...bioLabels(t), allPieces: t("author.allPieces") }} />
      <h2 style={{ font: "var(--text-h1)", letterSpacing: "var(--tracking-h1)", borderTop: "var(--stroke-block) solid var(--rule)", paddingTop: "var(--space-3)", margin: "var(--space-5) 0 var(--space-4)" }}>{t("author.pieces")}</h2>
      {a.articles.length === 0 && a.papers.length === 0 && !creative.length && <p>{t("author.none")}</p>}
      {a.articles.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "var(--space-5)" }}>
          {a.articles.map((x) => <div key={x.id}><p className="t-label">{BRANCH_LABEL[x.branch]}</p><ArticleCard article={x} labels={cardLabels(t, x)} /></div>)}
        </div>
      )}
      {a.papers.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, marginTop: "var(--space-5)" }}>
          {a.papers.map((p) => <li key={p.id} style={{ padding: "var(--space-3) 0", borderTop: "var(--stroke-hair) solid var(--rule)" }}><p className="t-label">{BRANCH_LABEL[p.branch]}</p><Link href={p.href}>{p.title}</Link> <span style={{ color: "var(--ink-muted)" }}>{formatDate(p.publishedAt)}</span></li>)}
        </ul>
      )}
      {!!creative.length && <WorkRows works={creative} anonymous={t("credit.anonymous")} />}
    </div>
  );
}
