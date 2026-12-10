"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "../Button";
import { AreaField, CheckField, ErrorSummary, Honeypot, RadioCards, SelectField, TextField, formStyles as s } from "../forms/fields";
import { formValues, useSubmit } from "../forms/useSubmit";
import { Challenge } from "../forms/Challenge";
import type { PITCH_LABEL_KEYS } from "./labels";
import { LICENCE_PREFERENCES } from "../../lib/forms/schemas";

type L = Record<(typeof PITCH_LABEL_KEYS)[number], string>;
type Option = { value: string; label: string };

export const CLAIM_EVENT = "wfu:claim";

export function PitchForm({ L, errors: E, formErrors, tracks, sections, topics, maxWords, days }: {
  L: L; errors: Record<string, string>; formErrors: Record<string, string>;
  tracks: Option[]; sections: Option[]; topics: Option[]; maxWords: number; days: string;
}) {
  const { state, errors, formError, result, submit } = useSubmit<{ ok: boolean; statusPath?: string; mailed?: boolean }>("/api/pitch");
  const [credit, setCredit] = useState("real");
  const [topic, setTopic] = useState("");
  const [words, setWords] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  // A Claim button elsewhere on the page asks this form to select a topic.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<{ id: string }>).detail?.id;
      if (!id) return;
      setTopic(id);
      root.current?.scrollIntoView({ behavior: "auto", block: "start" });
      root.current?.querySelector<HTMLElement>("#f-workingTitle")?.focus();
    };
    window.addEventListener(CLAIM_EVENT, on);
    return () => window.removeEventListener(CLAIM_EVENT, on);
  }, []);

  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);
  useEffect(() => { if (state === "error") document.getElementById("form-errors")?.focus(); }, [state]);

  const labelFor: Record<string, string> = { name: L["pitch.name"], email: L["pitch.email"], track: L["pitch.track"], creditMode: L["pitch.credit"], penName: L["pitch.penName"], workingTitle: L["pitch.workingTitle"], pitchText: L["pitch.text"], rights: L["pitch.rights"], consent: L["pitch.consent"], topicId: L["pitch.topic"], sectionId: L["pitch.section"], workSampleUrl: L["pitch.sample"], licencePreference: L["pitch.licence"] };
  const items = Object.entries(errors).map(([k, code]) => ({ id: `f-${k}`, text: `${labelFor[k] ?? k}: ${E[code] ?? E.required}` }));

  if (state === "done" && result?.statusPath) {
    const link = typeof window !== "undefined" ? `${window.location.origin}${result.statusPath}` : result.statusPath;
    return (
      <div className={s.success} ref={root}>
        <h2 tabIndex={-1} ref={done}>{L["pitch.successHeading"]}</h2>
        <p>{L["pitch.successText"].replace("{days}", days)}</p>
        <div className={s.linkBox}>{link}</div>
        <div><Button href={result.statusPath} kind="accent" arrow>{L["pitch.successLink"]}</Button></div>
        {result.mailed && <p className={s.hint}>{L["pitch.successMail"]}</p>}
      </div>
    );
  }

  return (
    <div ref={root} id="pitch" style={{ scrollMarginTop: "var(--space-5)" }}>
      <form className={s.form} noValidate onSubmit={(e) => { e.preventDefault(); void submit(formValues(e.currentTarget)); }} aria-labelledby={`${uid}-h`}>
        <h2 id={`${uid}-h`} style={{ font: "var(--text-h2)", letterSpacing: "var(--tracking-h2)" }}>{L["wfu.formHeading"]}</h2>
        <p className="t-lede">{L["wfu.formLede"]}</p>
        {state === "error" && <ErrorSummary heading={L["form.errorSummary"]} items={items} general={formError && !items.length ? formErrors[formError] : undefined} />}
        <Honeypot label={L["form.honeypotLabel"]} />
        <TextField name="name" label={L["pitch.name"]} hint={L["pitch.nameHint"]} required requiredLabel={L["form.required"]} autoComplete="name" maxLength={100} error={errors.name} errors={E} />
        <TextField name="email" type="email" label={L["pitch.email"]} hint={L["pitch.emailHint"]} required requiredLabel={L["form.required"]} autoComplete="email" maxLength={254} error={errors.email} errors={E} />
        <SelectField name="track" label={L["pitch.track"]} required requiredLabel={L["form.required"]} options={tracks} error={errors.track} errors={E} />
        <SelectField name="sectionId" label={L["pitch.section"]} options={[{ value: "", label: L["pitch.sectionAny"] }, ...sections]} error={errors.sectionId} errors={E} />
        {topics.length > 0 && (
          <SelectField name="topicId" label={L["pitch.topic"]} value={topic} onChange={setTopic} options={[{ value: "", label: L["pitch.topicNone"] }, ...topics]} error={errors.topicId} errors={E} />
        )}
        <RadioCards
          name="creditMode" legend={L["pitch.credit"]} note={L["pitch.credit.note"]} value={credit} onChange={setCredit} error={errors.creditMode} errors={E}
          options={[
            { value: "real", title: L["pitch.credit.real"], text: L["pitch.credit.realText"] },
            { value: "pen", title: L["pitch.credit.pen"], text: L["pitch.credit.penText"] },
            { value: "anonymous", title: L["pitch.credit.anonymous"], text: L["pitch.credit.anonymousText"] },
          ]}
        />
        {credit === "pen" && <TextField name="penName" label={L["pitch.penName"]} required requiredLabel={L["form.required"]} maxLength={60} error={errors.penName} errors={E} />}
        <TextField name="workingTitle" label={L["pitch.workingTitle"]} required requiredLabel={L["form.required"]} maxLength={140} error={errors.workingTitle} errors={E} />
        <AreaField
          name="pitchText" label={L["pitch.text"]} hint={L["pitch.textHint"].replace("{max}", String(maxWords))} required requiredLabel={L["form.required"]} maxLength={900}
          onInput={(v) => setWords(v.trim() ? v.trim().split(/\s+/).length : 0)} error={errors.pitchText} errors={E}
          footer={<div className={s.counter} data-over={words > maxWords} aria-live="polite">{L["pitch.words"].replace("{n}", String(words)).replace("{max}", String(maxWords))}</div>}
        />
        <TextField name="workSampleUrl" type="url" label={L["pitch.sample"]} hint={L["pitch.sampleHint"]} maxLength={500} error={errors.workSampleUrl} errors={E} />
        <SelectField name="licencePreference" label={L["pitch.licence"]} defaultValue="discuss" options={LICENCE_PREFERENCES.map((value) => ({ value, label: L[`pitch.licence.${value}`] }))} error={errors.licencePreference} errors={E} />
        <CheckField name="rights" label={L["pitch.rights"]} error={errors.rights} errors={E} />
        <CheckField name="consent" label={L["pitch.consent"]} error={errors.consent} errors={E} />
        <Challenge state={state} />
        <div><Button type="submit" kind="accent" size="l" arrow loading={state === "sending"}>{state === "sending" ? L["form.sending"] : L["pitch.submit"]}</Button></div>
      </form>
    </div>
  );
}
