import type { Metadata } from "next";
import { ContactForm } from "../../../../../components/ContactForm/ContactForm";
import { contactProps } from "../../../../../components/ContactForm/labels";
import { LegalNote } from "../../../../../components/forms/LegalNote";
import { GalleryWall } from "../../../../../components/Gallery/GalleryWall";
import styles from "../../../../../components/Gallery/Gallery.module.css";
import { Tag } from "../../../../../components/Tag/Tag";
import { getGalleryAll } from "../../../../../lib/content/repo";
import { GALLERY_FORMS } from "../../../../../lib/content/types";
import { getText } from "../../../../../lib/text/site-text";
import { absoluteUrl } from "../../../../../lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("gallery.title"), description: t("gallery.lede"), alternates: { canonical: absoluteUrl("/gallery") } };
}

export default async function Page() {
  const [t, items] = await Promise.all([getText(), getGalleryAll()]);
  const forms = Object.fromEntries(GALLERY_FORMS.map((f) => [f, t(`gallery.form.${f}` as "gallery.form.photography")]));
  const checks = ([1, 2, 3, 4, 5, 6] as const).map((n) => t(`gallery.check${n}` as "gallery.check1"));
  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-7)" }}>
      <Tag kind="guide">{t("gallery.title")}</Tag>
      <header style={{ borderTop: "var(--stroke-block) solid var(--rule)", marginTop: "var(--space-3)", paddingTop: "var(--space-4)" }}>
        <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)", maxWidth: 900, marginBottom: "var(--space-3)" }}>{t("gallery.title")}</h1>
        <p className="t-lede" style={{ maxWidth: 720 }}>{t("gallery.lede")}</p>
      </header>

      <GalleryWall
        items={items}
        L={{
          filter: t("gallery.filterLabel"), count: t("gallery.count", { n: "{n}" }), empty: t("gallery.empty"), open: t("gallery.open", { title: "{title}" }), untitled: t("gallery.untitled"),
          close: t("gallery.close"), prev: t("gallery.prev"), next: t("gallery.next"), dialog: t("gallery.dialog"),
          credit: t("gallery.meta.credit"), place: t("gallery.meta.place"), date: t("gallery.meta.date"), form: t("gallery.meta.form"), licence: t("gallery.meta.licence"), consent: t("gallery.meta.consent"),
          consentOk: t("gallery.consentOk"), related: t("gallery.related"), forms,
        }}
      />

      <section className={styles.send} aria-labelledby="send-work">
        <div>
          <h2 id="send-work">{t("gallery.sendHeading")}</h2>
          <p>{t("gallery.sendText")}</p>
          <h3 style={{ font: "var(--text-h4)", marginTop: "var(--space-4)" }}>{t("gallery.checklistHeading")}</h3>
          <ul className={styles.checklist}>{checks.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className={styles.note}>{t("gallery.safety")}</p>
          <p className={styles.note}>{t("gallery.takedown")}</p>
        </div>
        <div>
          <ContactForm {...contactProps(t, true)} topics={[{ value: "gallery", label: t("contact.topic.gallery") }]} defaultTopic="gallery" lockTopic id="send-work-form" />
          <div style={{ marginTop: "var(--space-3)" }}><LegalNote t={t} /></div>
        </div>
      </section>
    </div>
  );
}
