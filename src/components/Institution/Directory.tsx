import Link from "next/link";
import { Notice } from "../Notice/Notice";
import { Tag } from "../Tag/Tag";
import {
  GROUPS, REGISTER, getInstrument, groupHref, instrumentHref, instrumentsIn, registerCounts,
  type GroupKey, type Instrument,
} from "../../lib/institution/registry";
import { groupText, groupTitle, statusLabel } from "../../lib/institution/labels";
import type { TextFn } from "../../lib/text/site-text";
import { StatusChip } from "./InstrumentPage";
import styles from "./Directory.module.css";

function InstrumentCard({ doc, t }: { doc: Instrument; t: TextFn }) {
  return (
    <li>
      <Link href={instrumentHref(doc.slug)} className={styles.card}>
        <p className={styles.cardRef}>{doc.ref}</p>
        <h3 className={styles.cardTitle}>{doc.title}</h3>
        <p className={styles.cardText}>{doc.summary}</p>
        <div className={styles.cardFoot}>
          <StatusChip status={doc.status} label={statusLabel(t, doc.status)} />
          <span className={styles.cardGo}>{t("institution.open")} <span aria-hidden="true">→</span></span>
        </div>
      </Link>
    </li>
  );
}

function Hero({ tag, title, lede }: { tag: string; title: string; lede: string }) {
  return (
    <header className={styles.hero}>
      <Tag kind="guide">{tag}</Tag>
      <h1 className={styles.heroTitle}>{title}</h1>
      <p className={styles.heroLede}>{lede}</p>
    </header>
  );
}

/** /institution: the three groups, then the register of all twelve numbered instruments. */
export function InstitutionDirectory({ t }: { t: TextFn }) {
  const { published, total } = registerCounts();
  return (
    <div className={`page ${styles.page}`}>
      <Hero tag={t("institution.tag")} title={t("institution.title")} lede={t("institution.lede")} />

      <section aria-labelledby="start-h" className={styles.band}>
        <h2 id="start-h" className={styles.h2}>{t("institution.startHeading")}</h2>
        <ol className={styles.groups}>
          {GROUPS.map((g, i) => (
            <li key={g}>
              <Link href={groupHref(g)} className={styles.group}>
                <span className={styles.groupNum} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <h3 className={styles.groupTitle}>{groupTitle(t, g)}</h3>
                <p className={styles.groupText}>{groupText(t, g)}</p>
                <p className={styles.groupList}>{instrumentsIn(g).map((d) => d.ref).join(" · ")}</p>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section id="register" aria-labelledby="register-h" className={styles.band}>
        <h2 id="register-h" className={styles.h2}>{t("institution.register.title")}</h2>
        <p className={styles.regText}>{t("institution.register.text")}</p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">{t("institution.register.caption")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("institution.register.ref")}</th>
                <th scope="col">{t("institution.register.document")}</th>
                <th scope="col">{t("institution.register.status")}</th>
                <th scope="col">{t("institution.register.revision")}</th>
              </tr>
            </thead>
            <tbody>
              {REGISTER.map((r) => {
                const doc = r.slug ? getInstrument(r.slug) : undefined;
                return (
                  <tr key={r.ref + r.title} className={r.indent ? styles.indent : undefined}>
                    <th scope="row" className={styles.refCell}>{r.ref}</th>
                    <td>{doc ? <Link href={instrumentHref(doc.slug)}>{r.title}</Link> : r.title}</td>
                    <td>{doc ? <StatusChip status={doc.status} label={statusLabel(t, doc.status)} /> : r.heading ? null : <StatusChip status="in-preparation" label={t("institution.status.inPreparation")} />}</td>
                    <td className={styles.revCell}>{doc ? doc.revision : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className={styles.noticeWrap}>
          <Notice kind="editors-note" label={t("institution.notice.label")}>
            <p>{t("institution.register.count", { n: published, total })}</p>
          </Notice>
        </div>
      </section>
    </div>
  );
}

/** /institution/founding, /publishing, /legal: the instruments of one group as cards. */
export function GroupHub({ group, t }: { group: GroupKey; t: TextFn }) {
  return (
    <div className={`page ${styles.page}`}>
      <Hero tag={t("institution.tag")} title={groupTitle(t, group)} lede={groupText(t, group)} />
      <section className={styles.band} aria-label={groupTitle(t, group)}>
        <ul className={styles.cards}>
          {instrumentsIn(group).map((d) => <InstrumentCard key={d.slug} doc={d} t={t} />)}
        </ul>
      </section>
      <p className={styles.back}><Link href="/institution">{t("institution.nav.all")}</Link></p>
    </div>
  );
}
