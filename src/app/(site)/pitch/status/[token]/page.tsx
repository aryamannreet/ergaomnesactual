import type { Metadata } from "next";
import Link from "next/link";
import { CreditForm } from "../../../../../components/PitchStatus/CreditForm";
import styles from "../../../../../components/PitchStatus/PitchStatus.module.css";
import { Tag } from "../../../../../components/Tag/Tag";
import { tokenField } from "../../../../../lib/forms/schemas";
import { hashToken } from "../../../../../lib/identity/crypto";
import { pitchIdForToken, vaultAvailable } from "../../../../../lib/identity/vault";
import { pitchStore } from "../../../../../lib/pitch/store";
import { CREDIT_LOCKED, PITCH_STEPS, type PitchView } from "../../../../../lib/pitch/types";
import { errorLabels, formErrorLabels } from "../../../../../lib/text/pick";
import { getText } from "../../../../../lib/text/site-text";

/** Private page: never cached, never indexed, never sends the address as a referrer. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer", title: "Pitch" };

const fmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const date = (v?: string) => (v && !Number.isNaN(new Date(v).getTime()) ? fmt.format(new Date(v)) : undefined);

async function load(token: string): Promise<PitchView | null> {
  const parsed = tokenField.safeParse(token);
  const store = pitchStore();
  if (!parsed.success || !store || !vaultAvailable()) return null;
  try {
    const id = await pitchIdForToken(hashToken(parsed.data));
    return id ? await store.get(id) : null;
  } catch {
    return null;
  }
}

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [t, pitch] = await Promise.all([getText(), load(token)]);

  if (!pitch) {
    return <div className="page" style={{ paddingBlock: "var(--space-6)" }}><h1 style={{ font: "var(--text-h1)" }}>{t("status.title")}</h1><p role="status" style={{ marginTop: "var(--space-3)" }}>{t("status.notFound")}</p></div>;
  }

  const idx = (PITCH_STEPS as readonly string[]).indexOf(pitch.status);
  const draftDue = date(pitch.draftDue);
  const received = date(pitch.receivedAt);
  const locked = CREDIT_LOCKED.includes(pitch.status);
  const stepLabel = (s: (typeof PITCH_STEPS)[number]) => t(`status.step.${s}` as "status.step.received");

  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-7)" }}>
      <Tag kind="guide">{t("status.title")}</Tag>
      <h1 style={{ font: "var(--text-display-xl)", letterSpacing: "var(--tracking-display-xl)", margin: "var(--space-3) 0" }}>{pitch.workingTitle}</h1>
      <p className="t-lede" style={{ maxWidth: 640 }}>{t("status.lede")}</p>

      {pitch.status === "declined" || pitch.status === "withdrawn" ? (
        <div className={styles.panel} style={{ marginTop: "var(--space-4)" }} role="status">
          <h2 style={{ font: "var(--text-h2)" }}>{pitch.status === "declined" ? t("status.declined") : t("status.withdrawn")}</h2>
          <p>{pitch.status === "declined" ? t("status.declinedText") : t("status.withdrawnText")}</p>
          {pitch.status === "declined" && <p style={{ marginTop: "var(--space-3)" }}><Link href="/publications/contribute">{t("wfu.cta")}</Link></p>}
        </div>
      ) : (
        <ol className={styles.tracker} aria-label={t("status.trackerLabel")}>
          {PITCH_STEPS.map((s, i) => (
            <li key={s} className={styles.step} data-state={i < idx ? "done" : i === idx ? "current" : "todo"} aria-current={i === idx ? "step" : undefined}>
              <span className={styles.num} aria-hidden="true">{i + 1}</span>
              <span>{stepLabel(s)}</span>
              {i === idx && <span className="visually-hidden"> ({t("status.current")})</span>}
            </li>
          ))}
        </ol>
      )}

      <dl className={styles.facts}>
        <dt>{t("status.track")}</dt><dd>{t(`wfu.track.${pitch.track}.title` as "wfu.track.regular.title")}</dd>
        {received && <><dt>{t("status.received", { date: "" }).trim() || "Received"}</dt><dd>{received}</dd></>}
        {draftDue && <><dt>{t("status.draftDue", { date: "" }).trim() || "Draft due"}</dt><dd>{draftDue}</dd></>}
      </dl>

      <section className={styles.section}>
        {locked ? <p className={styles.panel}>{t("status.creditLocked")}</p> : (
          <CreditForm
            token={token} initialMode={pitch.creditMode} initialPen={pitch.penName} errors={errorLabels(t)} formErrors={formErrorLabels(t)}
            L={{
              heading: t("status.creditHeading"), legend: t("pitch.credit"), note: t("pitch.credit.note"), real: t("pitch.credit.real"), realText: t("pitch.credit.realText"),
              pen: t("pitch.credit.pen"), penText: t("pitch.credit.penText"), anonymous: t("pitch.credit.anonymous"), anonymousText: t("pitch.credit.anonymousText"),
              penName: t("pitch.penName"), submit: t("status.creditSubmit"), saved: t("status.creditSaved"), sending: t("form.sending"), summary: t("form.errorSummary"), honeypot: t("form.honeypotLabel"),
            }}
          />
        )}
      </section>
    </div>
  );
}
