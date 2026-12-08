import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Blocks } from "../../../components/blocks/Blocks";
import { getPage, getPageSlugs } from "../../../lib/content/repo";
import { isReservedSlug } from "../../../lib/reserved-slugs";
import { absoluteUrl } from "../../../lib/site-url";
import { formatDateLong } from "../../../lib/format";
import { getText } from "../../../lib/text/site-text";

type Props = { params: Promise<{ slug: string }> };

/** Custom pages only. System routes (writing, team, ...) are real folders and win over this one; reserved slugs are refused here as a second guard. */
export async function generateStaticParams() {
  return (await getPageSlugs()).filter((s) => !isReservedSlug(s)).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedSlug(slug)) return {};
  const p = await getPage(slug);
  if (!p) return {};
  return { title: p.seoTitle ?? p.title, description: p.seoDescription, alternates: { canonical: absoluteUrl(`/${p.slug}`) } };
}

export default async function CustomPage({ params }: Props) {
  const { slug } = await params;
  if (isReservedSlug(slug)) notFound();
  const p = await getPage(slug);
  if (!p) notFound();
  if (p.canonicalSlug !== slug) permanentRedirect(`/${p.canonicalSlug}`);
  const t = await getText();
  // The page can force Concrete (light) or Night (dark) for its own content; tokens key off data-theme.
  const override = p.themeOverride === "concrete" ? "light" : p.themeOverride === "night" ? "dark" : undefined;
  const heroFirst = p.blocks[0]?._type === "hero";
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-6)", ...(override ? { background: "var(--ground)", color: "var(--ink)" } : {}) }} data-theme={override}>
      {!heroFirst && (
        <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", paddingTop: "var(--space-4)", marginBottom: "var(--space-5)" }}>
          <h1 style={{ font: "var(--text-display)", letterSpacing: "var(--tracking-display)" }}>{p.title}</h1>
          {p.lastUpdatedDate && <p style={{ font: "var(--text-caption)", color: "var(--ink-muted)", marginTop: "var(--space-2)" }}>{t("page.lastUpdated", { date: formatDateLong(p.lastUpdatedDate) })}</p>}
        </header>
      )}
      <Blocks blocks={p.blocks} t={t} heroIsH1={heroFirst} />
    </div>
  );
}
