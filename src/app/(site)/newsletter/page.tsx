import type { Metadata } from "next";
import { InstrumentLinks } from "../../../components/Institution/InstrumentLinks";
import { LegalNote } from "../../../components/forms/LegalNote";
import { NewsletterForm } from "../../../components/NewsletterBlock/NewsletterForm";
import { Tag } from "../../../components/Tag/Tag";
import { errorLabels, formErrorLabels } from "../../../lib/text/pick";
import { getText } from "../../../lib/text/site-text";
import { absoluteUrl } from "../../../lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("newsletter.title"), description: t("newsletter.text"), alternates: { canonical: absoluteUrl("/newsletter") } };
}

export default async function Page() {
  const t = await getText();
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-7)" }}>
      <Tag kind="guide">{t("newsletter.title")}</Tag>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", marginTop: "var(--space-3)", paddingTop: "var(--space-4)", marginBottom: "var(--space-5)" }}>
        <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)", maxWidth: 900, marginBottom: "var(--space-3)" }}>{t("newsletter.heading")}</h1>
        <p className="t-lede" style={{ maxWidth: 640 }}>{t("newsletter.text")}</p>
      </header>
      <NewsletterForm
        errors={errorLabels(t)} formErrors={formErrorLabels(t)}
        L={{ email: t("newsletter.email"), consent: t("newsletter.consent"), submit: t("newsletter.subscribe"), sending: t("form.sending"), required: t("form.required"), summary: t("form.errorSummary"), honeypot: t("form.honeypotLabel"), privacy: t("newsletter.privacy"), successHeading: t("newsletter.successHeading"), successText: t("newsletter.successText"), interest: t("newsletter.interest"), originals: t("originals.title"), publications: t("publications.title"), both: t("newsletter.both") }}
      />
      <p style={{ marginTop: "var(--space-4)" }}><a href="https://buttondown.com/login?subscriber=1">{t("newsletter.manage")}</a></p>
      <div style={{ marginTop: "var(--space-4)" }}><LegalNote t={t} /></div>
      <div style={{ marginTop: "var(--space-5)" }}>
        <InstrumentLinks slugs={["manifesto", "privacy"]} heading={t("institution.links.newsletter.heading")} text={t("institution.links.newsletter.text")} />
      </div>
    </div>
  );
}
