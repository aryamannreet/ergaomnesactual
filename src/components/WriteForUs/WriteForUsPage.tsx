import { Button } from "../Button";
import { InstrumentLinks } from "../../components/Institution/InstrumentLinks";
import { LegalNote } from "../forms/LegalNote";
import { errorLabels, formErrorLabels, pickText } from "../../lib/text/pick";
import type { TextFn } from "../../lib/text/site-text";
import type { SiteSettings } from "../../lib/settings/settings";
import type { SectionDTO, WantedTopicDTO } from "../../lib/content/types";
import { PITCH_MAX_WORDS, TRACKS } from "../../lib/forms/schemas";
import { ClaimButton } from "./ClaimButton";
import { PITCH_LABEL_KEYS } from "./labels";
import { PitchForm } from "./PitchForm";
import styles from "./WriteForUs.module.css";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const STEP_KEYS = [1, 2, 3, 4, 5] as const;
const PERK_KEYS = ["wfu.perk1", "wfu.perk2", "wfu.perk3", "wfu.perk4"] as const;

export function WriteForUsPage({ t, settings, sections, topics, canSubmit }: { t: TextFn; settings: SiteSettings; sections: SectionDTO[]; topics: WantedTopicDTO[]; canSubmit: boolean }) {
  const w = settings.writeForUs;
  const days = String(w.responseTimeDays ?? t("pitch.responseDays"));

  // Records from Settings win; otherwise the editable Site text defaults.
  const tracks = TRACKS.map((key) => {
    const rec = w.tracks.find((x) => x.key === key);
    const facts = rec?.facts?.length ? rec.facts : ([1, 2, 3] as const).map((n) => t(`wfu.track.${key}.fact${n}` as "wfu.track.regular.fact1"));
    return { key, title: rec?.title ?? t(`wfu.track.${key}.title` as "wfu.track.regular.title"), text: rec?.text ?? t(`wfu.track.${key}.text` as "wfu.track.regular.text"), facts };
  });
  const steps = STEP_KEYS.map((n, i) => {
    const rec = w.steps[i];
    return { name: rec?.name ?? t(`wfu.step${n}.name` as "wfu.step1.name"), text: rec?.text ?? t(`wfu.step${n}.text` as "wfu.step1.text"), time: rec?.time ?? t(`wfu.step${n}.time` as "wfu.step1.time") };
  });
  const perks = w.perks.length ? w.perks : PERK_KEYS.map((k) => t(k));

  return (
    <div className="page" style={{ paddingBlock: "var(--space-5) var(--space-7)" }}>
      <header className={styles.hero}>
        <span className={styles.promise}>{t("wfu.promise")}</span>
        <h1>{t("wfu.heroTitle")}</h1>
        <p>{t("wfu.lede")}</p>
        <div><Button href="#pitch" kind="default" size="l" arrow>{t("wfu.cta")}</Button></div>
      </header>

      <section className={styles.section} aria-labelledby="wfu-tracks">
        <h2 id="wfu-tracks">{t("wfu.tracksHeading")}</h2>
        <div className={styles.grid3}>
          {tracks.map((tr, i) => (
            <article key={tr.key} className={styles.card}>
              <span className={styles.num} aria-hidden="true">{i + 1}</span>
              <h3>{tr.title}</h3>
              <p>{tr.text}</p>
              <ul className={styles.facts}>{tr.facts.slice(0, 3).map((f) => <li key={f}>{f}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="wfu-steps">
        <h2 id="wfu-steps">{t("wfu.stepsHeading")}</h2>
        <ol className={styles.grid5} style={{ listStyle: "none", padding: 0 }}>
          {steps.map((s, i) => (
            <li key={s.name} className={styles.card}>
              <span className={styles.num} aria-hidden="true">{i + 1}</span>
              <h3>{s.name}</h3>
              <p>{s.text}</p>
              <span className={styles.time}>{s.time}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="wfu-topics">
        <h2 id="wfu-topics">{t("wfu.topicsHeading")}</h2>
        <p className={styles.lede}>{t("wfu.topicsLede")}</p>
        {topics.length === 0 ? <p>{t("wfu.topicsEmpty")}</p> : (
          <ul className={styles.topics}>
            {topics.map((tp) => (
              <li key={tp._id} className={styles.topic}>
                <div>
                  <h3>{tp.title}</h3>
                  <div className={styles.meta}>
                    {tp.section && <span>{t("wfu.topicSection")}: {tp.section}</span>}
                    {tp.length && <span>{t("wfu.topicLength")}: {tp.length}</span>}
                    {tp.deadline && !Number.isNaN(new Date(tp.deadline).getTime()) && <span>{t("wfu.topicDeadline")}: {fmt.format(new Date(tp.deadline))}</span>}
                  </div>
                </div>
                {canSubmit && <ClaimButton id={tp._id} label={t("wfu.claim")} ariaLabel={`${t("wfu.claim")}: ${tp.title}`} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section} aria-labelledby="wfu-perks">
        <h2 id="wfu-perks">{t("wfu.perksHeading")}</h2>
        <ul className={styles.perks}>{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>

      <section className={styles.section} aria-label={t("wfu.formHeading")}>
        {canSubmit ? (
          <PitchForm
            L={pickText(t, PITCH_LABEL_KEYS)} errors={errorLabels(t)} formErrors={formErrorLabels(t)} maxWords={PITCH_MAX_WORDS} days={days}
            tracks={tracks.map((x) => ({ value: x.key, label: x.title }))}
            sections={sections.map((s) => ({ value: s._id ?? "", label: s.name })).filter((s) => s.value)}
            topics={topics.map((x) => ({ value: x._id, label: x.title }))}
          />
        ) : <p role="status">{t("form.error.unavailable")}</p>}
        <div style={{ marginTop: "var(--space-4)" }}><LegalNote t={t} /></div>
        <p className="t-caption" style={{ marginTop: "var(--space-3)", maxWidth: 720 }}>{t("pitch.trackerNote")}</p>
      </section>

      <section className={styles.section} aria-label={t("institution.links.write.heading")}>
        <InstrumentLinks slugs={["editorial-code", "publication", "ethics", "copyright", "anonymity", "agreement"]} heading={t("institution.links.write.heading")} text={t("institution.links.write.text")} />
      </section>

      <section className={styles.section} aria-labelledby="wfu-privacy">
        <div className={styles.privacy}>
          <h3 id="wfu-privacy">{t("pitch.privacyHeading")}</h3>
          <p>{t("pitch.privacyLine")}</p>
          {w.encryptedContactText && <p><strong>{t("pitch.secureContact")}</strong> {w.encryptedContactText}</p>}
        </div>
      </section>
    </div>
  );
}
