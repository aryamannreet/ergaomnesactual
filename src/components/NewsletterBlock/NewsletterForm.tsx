"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { CheckField, ErrorSummary, Honeypot, SelectField, TextField, formStyles as s } from "../forms/fields";
import { formValues, useSubmit } from "../forms/useSubmit";
import { CHALLENGE_ENABLED, Challenge, type ChallengeStatus } from "../forms/Challenge";

export type NewsletterLabels = {
  email: string; consent: string; submit: string; sending: string; required: string; summary: string; honeypot: string; privacy: string;
  successHeading: string; successText: string;
  interest: string; originals: string; publications: string; both: string;
};

/** Double opt-in signup: the server asks Buttondown to send a confirmation email; nobody is subscribed until they click it. */
export function NewsletterForm({ L, errors: E, formErrors, id = "nl", defaultInterest }: { L: NewsletterLabels; errors: Record<string, string>; formErrors: Record<string, string>; id?: string; defaultInterest?: "originals" | "publications" | "both" }) {
  const { state, errors, formError, submit } = useSubmit<{ ok: boolean }>("/api/newsletter");
  const done = useRef<HTMLHeadingElement>(null);
  const [check, setCheck] = useState<ChallengeStatus>("pending");
  const blocked = CHALLENGE_ENABLED && check !== "ready";
  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);

  if (state === "done") {
    return <div className={s.success} role="status"><h2 tabIndex={-1} ref={done}>{L.successHeading}</h2><p>{L.successText}</p></div>;
  }
  const items = Object.entries(errors).map(([k, c]) => ({ id: `f-${k}`, text: `${k === "email" ? L.email : k === "interest" ? L.interest : L.consent}: ${E[c] ?? E.required}` }));
  return (
    <form className={s.form} noValidate onSubmit={(e) => { e.preventDefault(); void submit(formValues(e.currentTarget)); }} aria-label={L.submit} id={id}>
      {state === "error" && <ErrorSummary heading={L.summary} items={items} general={formError && !items.length ? formErrors[formError] : undefined} />}
      <Honeypot label={L.honeypot} />
      <TextField name="email" type="email" label={L.email} required requiredLabel={L.required} autoComplete="email" maxLength={254} error={errors.email} errors={E} />
      <SelectField name="interest" defaultValue={defaultInterest} label={L.interest} required requiredLabel={L.required} error={errors.interest} errors={E} options={[
        { value: "", label: "Choose an option" }, { value: "originals", label: L.originals },
        { value: "publications", label: L.publications }, { value: "both", label: L.both },
      ]} />
      <CheckField name="consent" label={L.consent} error={errors.consent} errors={E} />
      <p className={s.hint}>{L.privacy}</p>
      <Challenge state={state} onStatus={setCheck} />
      <div><Button type="submit" kind="accent" size="l" arrow disabled={blocked} loading={state === "sending"}>{state === "sending" ? L.sending : L.submit}</Button></div>
    </form>
  );
}
