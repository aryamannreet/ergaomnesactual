import type { Metadata } from "next";
import { getGlossary } from "../../../lib/content/repo";
import { getText } from "../../../lib/text/site-text";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("glossary.title"), description: t("glossary.lede") };
}

export default async function Glossary() {
  const [t, terms] = await Promise.all([getText(), getGlossary()]);
  const sorted = [...terms].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)", maxWidth: 820 }}>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", paddingTop: "var(--space-4)", marginBottom: "var(--space-5)" }}>
        <h1 style={{ font: "var(--text-display)", letterSpacing: "var(--tracking-display)" }}>{t("glossary.title")}</h1>
        <p className="t-lede" style={{ marginTop: "var(--space-3)" }}>{t("glossary.lede")}</p>
      </header>
      {sorted.length === 0 ? <p>{t("glossary.none")}</p> : (
        <dl>
          {sorted.map((g) => (
            <div key={g._id} id={g.slug} style={{ padding: "var(--space-3) 0", borderTop: "var(--stroke-hair) solid var(--rule)", scrollMarginTop: "var(--space-4)" }}>
              <dt style={{ font: "var(--text-h3)", letterSpacing: "var(--tracking-h3)" }}>{g.term}</dt>
              <dd style={{ margin: "var(--space-1) 0 0", font: "var(--text-body)" }}>{g.definition}{g.source && <span style={{ display: "block", font: "var(--text-caption)", color: "var(--ink-muted)", marginTop: "var(--space-1)" }}>{g.source}</span>}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
