import { Button } from "../Button";
import { errorLabels, formErrorLabels } from "../../lib/text/pick";
import { getText } from "../../lib/text/site-text";
import { NewsletterForm } from "./NewsletterForm";
import styles from "./NewsletterBlock.module.css";

/**
 * The red block that closes a page. With `href` it is a call to action that links somewhere (for example
 * Write for us). Without `href` it holds the newsletter signup form. Copy comes from Site text or the page block.
 */
export async function NewsletterBlock({ heading, text, label, href, defaultInterest }: { heading: string; text?: string; label: string; href?: string; defaultInterest?: "originals" | "publications" | "both" }) {
  const t = href ? null : await getText();
  return (
    <section className={styles.block} aria-labelledby="newsletter-heading" data-form={href ? undefined : "true"}>
      <div>
        <h2 id="newsletter-heading" className={styles.heading}>{heading}</h2>
        {text && <p className={styles.text}>{text}</p>}
      </div>
      {href || !t ? (
        <Button href={href ?? "/newsletter"} kind="default" size="l" arrow>{label}</Button>
      ) : (
        <div className={styles.form}>
          <NewsletterForm
            id="nl-block" defaultInterest={defaultInterest} errors={errorLabels(t)} formErrors={formErrorLabels(t)}
            L={{ email: t("newsletter.email"), consent: t("newsletter.consent"), submit: label, sending: t("form.sending"), required: t("form.required"), summary: t("form.errorSummary"), honeypot: t("form.honeypotLabel"), privacy: t("newsletter.privacy"), successHeading: t("newsletter.successHeading"), successText: t("newsletter.successText"), interest: t("newsletter.interest"), originals: t("originals.title"), publications: t("publications.title"), both: t("newsletter.both") }}
          />
        </div>
      )}
    </section>
  );
}
