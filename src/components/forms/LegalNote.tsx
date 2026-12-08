import Link from "next/link";
import { safeHref } from "../../lib/safe/href";
import type { TextFn } from "../../lib/text/site-text";
import styles from "./Form.module.css";

/** "Read our {privacy} and {guidelines}": the sentence comes from Site text, the two links from Site text too. */
export function LegalNote({ t }: { t: TextFn }) {
  const parts = t("legal.formsNote").split(/(\{privacy\}|\{guidelines\})/);
  return (
    <p className={styles.legalNote}>
      {parts.map((p, i) =>
        p === "{privacy}" ? <Link key={i} href={safeHref(t("legal.privacyHref"))}>{t("legal.privacyLabel")}</Link>
        : p === "{guidelines}" ? <Link key={i} href={safeHref(t("legal.guidelinesHref"))}>{t("legal.guidelinesLabel")}</Link>
        : <span key={i}>{p}</span>)}
    </p>
  );
}
