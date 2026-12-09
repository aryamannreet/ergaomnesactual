import type { Metadata } from "next";
import { InstrumentLinks } from "../../../components/Institution/InstrumentLinks";
import { ContactForm } from "../../../components/ContactForm/ContactForm";
import { contactProps } from "../../../components/ContactForm/labels";
import { LegalNote } from "../../../components/forms/LegalNote";
import { Tag } from "../../../components/Tag/Tag";
import { getSettings } from "../../../lib/settings/settings";
import { getText } from "../../../lib/text/site-text";
import { absoluteUrl } from "../../../lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("contact.title"), description: t("contact.lede"), alternates: { canonical: absoluteUrl("/contact") } };
}

export default async function Page() {
  const [t, settings] = await Promise.all([getText(), getSettings()]);
  const topics = (["general", "press", "correction", "takedown"] as const).map((k) => ({ value: k, label: t(`contact.topic.${k}` as "contact.topic.general") }));
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-7)" }}>
      <Tag kind="guide">{t("contact.title")}</Tag>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", marginTop: "var(--space-3)", paddingTop: "var(--space-4)", marginBottom: "var(--space-5)" }}>
        <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)", maxWidth: 900, marginBottom: "var(--space-3)" }}>{t("contact.title")}</h1>
        <p className="t-lede" style={{ maxWidth: 640 }}>{t("contact.lede")}</p>
        <p style={{ marginTop: "var(--space-3)", maxWidth: 640 }}>{t("contact.takedownNote")}</p>
        {settings.contactEmail && <p style={{ marginTop: "var(--space-2)" }}>{t("contact.mailbox")}: <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></p>}
      </header>
      <ContactForm {...contactProps(t)} topics={topics} defaultTopic="general" />
      <div style={{ marginTop: "var(--space-4)" }}><LegalNote t={t} /></div>
      <div style={{ marginTop: "var(--space-5)" }}>
        <InstrumentLinks slugs={["complaints", "privacy", "copyright"]} heading={t("institution.links.contact.heading")} text={t("institution.links.contact.text")} />
      </div>
    </div>
  );
}
