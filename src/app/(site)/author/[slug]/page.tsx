import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "../../../../components/ArticleCard/ArticleCard";
import { cardLabels, bioLabels } from "../../../../components/ArticlePage/ArticlePage";
import { AuthorBio } from "../../../../components/AuthorBio/AuthorBio";
import { getAuthor, getPeople } from "../../../../lib/content/repo";
import { formatDate } from "../../../../lib/format";
import { getText } from "../../../../lib/text/site-text";
import Link from "next/link";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPeople()).filter((p) => p.slug).map((p) => ({ slug: p.slug! }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAuthor((await params).slug);
  return a ? { title: a.person.displayName, description: a.person.bio } : {};
}

export default async function Author({ params }: Props) {
  const a = await getAuthor((await params).slug);
  if (!a) notFound();
  const t = await getText();
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)" }}>
      <AuthorBio pageTitle credit={{ kind: "person", person: a.person, mode: a.person.kind }} labels={{ ...bioLabels(t), allPieces: t("author.allPieces") }} />
      <h2 style={{ font: "var(--text-h1)", letterSpacing: "var(--tracking-h1)", borderTop: "var(--stroke-block) solid var(--rule)", paddingTop: "var(--space-3)", margin: "var(--space-5) 0 var(--space-4)" }}>{t("author.pieces")}</h2>
      {a.articles.length === 0 && a.papers.length === 0 && <p>{t("author.none")}</p>}
      {a.articles.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "var(--space-5)" }}>
          {a.articles.map((x) => <ArticleCard key={x.id} article={x} labels={cardLabels(t, x)} />)}
        </div>
      )}
      {a.papers.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, marginTop: "var(--space-5)" }}>
          {a.papers.map((p) => <li key={p.id} style={{ padding: "var(--space-3) 0", borderTop: "var(--stroke-hair) solid var(--rule)" }}><Link href={p.href}>{p.title}</Link> <span style={{ color: "var(--ink-muted)" }}>{formatDate(p.publishedAt)}</span></li>)}
        </ul>
      )}
    </div>
  );
}
