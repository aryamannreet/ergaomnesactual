"use client";

import { useState } from "react";
import { Button } from "../Button";
import { ErrorSummary, Honeypot, RadioCards, TextField, formStyles as s } from "../forms/fields";
import { formValues, useSubmit } from "../forms/useSubmit";

type Props = {
  token: string; initialMode: string; initialPen?: string; errors: Record<string, string>; formErrors: Record<string, string>;
  L: { heading: string; legend: string; note: string; real: string; realText: string; pen: string; penText: string; anonymous: string; anonymousText: string; penName: string; submit: string; saved: string; sending: string; summary: string; honeypot: string };
};

export function CreditForm({ token, initialMode, initialPen, errors: E, formErrors, L }: Props) {
  const { state, errors, formError, submit } = useSubmit<{ ok: boolean }>("/api/pitch/credit");
  const [mode, setMode] = useState(initialMode);
  return (
    <form className={s.form} noValidate onSubmit={(e) => { e.preventDefault(); void submit({ ...formValues(e.currentTarget), token }); }} aria-labelledby="credit-h">
      <h2 id="credit-h" style={{ font: "var(--text-h2)", letterSpacing: "var(--tracking-h2)" }}>{L.heading}</h2>
      {state === "error" && <ErrorSummary heading={L.summary} items={Object.entries(errors).map(([k, c]) => ({ id: `f-${k}`, text: E[c] ?? E.required }))} general={formError && !Object.keys(errors).length ? formErrors[formError] : undefined} />}
      {state === "done" && <p role="status" className={s.success}>{L.saved}</p>}
      <Honeypot label={L.honeypot} />
      <RadioCards
        name="creditMode" legend={L.legend} note={L.note} value={mode} onChange={setMode} error={errors.creditMode} errors={E}
        options={[{ value: "real", title: L.real, text: L.realText }, { value: "pen", title: L.pen, text: L.penText }, { value: "anonymous", title: L.anonymous, text: L.anonymousText }]}
      />
      {mode === "pen" && <TextField name="penName" label={L.penName} defaultValue={initialPen} required maxLength={60} error={errors.penName} errors={E} />}
      <div><Button type="submit" loading={state === "sending"}>{state === "sending" ? L.sending : L.submit}</Button></div>
    </form>
  );
}
