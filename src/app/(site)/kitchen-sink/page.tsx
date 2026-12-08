import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Button, TextLink, IconButton } from "../../../components/Button";
import { Tag } from "../../../components/Tag/Tag";
import { Notice } from "../../../components/Notice/Notice";
import { getText } from "../../../lib/text/site-text";

export const metadata: Metadata = { title: "Components", robots: { index: false, follow: false } };

/** Development-only component sheet. Returns 404 in production. */
export default async function KitchenSink() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getText();
  const row = { display: "flex", gap: "var(--space-4)", flexWrap: "wrap", alignItems: "center", marginBottom: "var(--space-5)" } as const;
  return (
    <div className="page page-band">
      <h1 className="t-h2" style={{ marginBottom: "var(--space-4)" }}>Components</h1>
      <div style={row}>
        <Button>{t("demo.primaryAction")}</Button>
        <Button kind="accent">{t("demo.accentAction")}</Button>
        <Button kind="ghost">{t("demo.ghostAction")}</Button>
        <Button disabled>{t("demo.disabledAction")}</Button>
        <Button loading>{t("demo.loadingAction")}</Button>
      </div>
      <div style={row}>
        <Button size="s">S</Button>
        <Button>M</Button>
        <Button size="l" kind="accent">L</Button>
        <Button href="/" arrow>{t("demo.primaryAction")}</Button>
        <TextLink href="/">{t("demo.ghostAction")}</TextLink>
        <IconButton label="Menu">+</IconButton>
      </div>
      <div style={row}>
        <Tag kind="explainer">{t("tag.explainer")}</Tag>
        <Tag kind="analysis">{t("tag.analysis")}</Tag>
        <Tag kind="opinion">{t("tag.opinion")}</Tag>
        <Tag kind="guide">{t("tag.guide")}</Tag>
      </div>
      <div style={{ display: "grid", gap: "var(--space-4)", maxWidth: 760 }}>
        <Notice kind="correction" label={t("notice.correction")} date="2026-12-12">{t("demo.correctionBody")}</Notice>
        <Notice kind="editors-note" label={t("notice.editorsNote")} date="2026-12-09">{t("demo.editorsNoteBody")}</Notice>
        <Notice kind="disclosure" label={t("notice.disclosure")}>{t("demo.disclosureBody")}</Notice>
        <Notice kind="disclaimer" label={t("notice.disclaimer")}>{t("demo.disclaimerBody")}</Notice>
      </div>
    </div>
  );
}
