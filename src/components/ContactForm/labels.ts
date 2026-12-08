import { errorLabels, formErrorLabels } from "../../lib/text/pick";
import type { TextFn } from "../../lib/text/site-text";
import type { ContactLabels } from "./ContactForm";

export const contactProps = (t: TextFn, withChecklist = false) => ({
  errors: errorLabels(t),
  formErrors: formErrorLabels(t),
  L: {
    name: t("contact.name"), email: t("contact.email"), emailHint: t("contact.emailHint"), topic: t("contact.topic"), about: t("contact.about"),
    message: t("contact.message"), messageHint: t("contact.messageHint", { max: 3000 }), consent: t("contact.consent"), submit: t("contact.submit"), sending: t("form.sending"),
    required: t("form.required"), summary: t("form.errorSummary"), honeypot: t("form.honeypotLabel"), successHeading: t("contact.successHeading"), successText: t("contact.successText"),
    ...(withChecklist ? { checklist: t("gallery.checklistConfirm") } : {}),
  } satisfies ContactLabels,
});
