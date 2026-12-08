"use client";

import { useCallback, useState } from "react";

export type Errors = Record<string, string>;
export type SubmitState = "idle" | "sending" | "done" | "error";

/**
 * Posts JSON to a form endpoint. The server is the authority: it returns error CODES per field and a
 * top-level code. Components map codes to Site text. Nothing is stored or logged in the browser.
 */
export function useSubmit<R extends { ok: boolean }>(endpoint: string) {
  const [state, setState] = useState<SubmitState>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<(R & Record<string, unknown>) | null>(null);

  const submit = useCallback(async (payload: Record<string, unknown>) => {
    setState("sending"); setErrors({}); setFormError(null);
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), credentials: "same-origin", cache: "no-store" });
      const data = (await res.json().catch(() => null)) as (R & { code?: string; errors?: Errors }) | null;
      if (res.ok && data?.ok) { setResult(data); setState("done"); return true; }
      setErrors(data?.errors ?? {});
      setFormError(data?.code ?? "unavailable");
      setState("error");
      return false;
    } catch {
      setFormError("unavailable");
      setState("error");
      return false;
    }
  }, [endpoint]);

  const reset = useCallback(() => { setState("idle"); setErrors({}); setFormError(null); setResult(null); }, []);
  return { state, errors, formError, result, submit, reset };
}

/** Collect a form's fields as a plain object. Checkboxes become booleans. */
export function formValues(form: HTMLFormElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const el of Array.from(form.elements)) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) || !el.name) continue;
    if (el instanceof HTMLInputElement && el.type === "checkbox") out[el.name] = el.checked;
    else if (el instanceof HTMLInputElement && el.type === "radio") { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  }
  return out;
}
