"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "../Button";
import { AreaField, CheckField, ErrorSummary, Honeypot, SelectField, TextField, formStyles as s } from "../forms/fields";
import { formValues, useSubmit } from "../forms/useSubmit";
import { Challenge } from "../forms/Challenge";

export type ContactLabels = {
  name: string; email: string; emailHint: string; topic: string; about: string; message: string; messageHint: string; consent: string; submit: string; sending: string;
  required: string; summary: string; honeypot: string; successHeading: string; successText: string; checklist?: string;
};

/** Contact and gallery-submission form. Sends through /api/contact (Resend). Text only: no files are accepted. */
export function ContactForm({ L, errors: E, formErrors, topics, defaultTopic, lockTopic = false, id }: {
  L: ContactLabels; errors: Record<string, string>; formErrors: Record<string, string>;
  topics: { value: string; label: string }[]; defaultTopic: string; lockTopic?: boolean; id?: string;
}) {
  const { state, errors, formError, submit } = useSubmit<{ ok: boolean }>("/api/contact");
  // /contact?topic=correction&about=/writing/some-piece pre-fills the form (used by "Report an error").
  // Read through useSyncExternalStore so the server render and first client render agree.
  const search = useSyncExternalStore(() => () => {}, () => window.location.search, () => "");
  const q = new URLSearchParams(lockTopic ? "" : search);
  const paramTopic = q.get("topic");
  const paramAbout = q.get("about");
  const [pickedTopic, setTopic] = useState<string | null>(null);
  const [typedAbout, setAbout] = useState<string | null>(null);
  const topic = pickedTopic ?? (paramTopic && topics.some((o) => o.value === paramTopic) ? paramTopic : defaultTopic);
  const about = typedAbout ?? (paramAbout && /^(\/(?!\/)|https:\/\/)/.test(paramAbout) && paramAbout.length <= 300 ? paramAbout : "");
  const done = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);
  useEffect(() => { if (state === "error") document.getElementById("form-errors")?.focus(); }, [state]);

  if (state === "done") {
    return <div className={s.success} role="status"><h2 tabIndex={-1} ref={done}>{L.successHeading}</h2><p>{L.successText}</p></div>;
  }
  const labelFor: Record<string, string> = { name: L.name, email: L.email, topic: L.topic, about: L.about, message: L.message, consent: L.consent, checklist: L.checklist ?? "" };
  const items = Object.entries(errors).map(([k, c]) => ({ id: `f-${k}`, text: `${labelFor[k] ?? k}: ${E[c] ?? E.required}` }));
  
  return (
    <form className={s.form} noValidate id={id} onSubmit={(e) => { e.preventDefault(); void submit(formValues(e.currentTarget)); }} aria-label={L.submit}>
      {state === "error" && <ErrorSummary heading={L.summary} items={items} general={formError && !items.length ? formErrors[formError] : undefined} />}
      <Honeypot label={L.honeypot} />
      <TextField name="name" label={L.name} required requiredLabel={L.required} autoComplete="name" maxLength={100} error={errors.name} errors={E} />
      <TextField name="email" type="email" label={L.email} hint={L.emailHint} required requiredLabel={L.required} autoComplete="email" maxLength={254} error={errors.email} errors={E} />
      {lockTopic ? <input type="hidden" name="topic" value={topic} /> : <SelectField name="topic" label={L.topic} value={topic} onChange={setTopic} options={topics} required requiredLabel={L.required} error={errors.topic} errors={E} />}
      <div className={s.field}>
        <label className={s.label} htmlFor="f-about">{L.about}</label>
        <input className={s.input} id="f-about" name="about" type="text" maxLength={300} value={about} onChange={(e) => setAbout(e.currentTarget.value)} aria-invalid={errors.about ? true : undefined} />
        {errors.about && <div className={s.error} role="alert">{E[errors.about] ?? E.required}</div>}
      </div>
      <AreaField name="message" label={L.message} hint={L.messageHint} required requiredLabel={L.required} maxLength={3000} error={errors.message} errors={E} />
      {topic === "gallery" && L.checklist && <CheckField name="checklist" label={L.checklist} error={errors.checklist} errors={E} />}
      <CheckField name="consent" label={L.consent} error={errors.consent} errors={E} />
      <Challenge state={state} />
      <div><Button type="submit" kind="accent" size="l" arrow loading={state === "sending"}>{state === "sending" ? L.sending : L.submit}</Button></div>
    </form>
  );
}
