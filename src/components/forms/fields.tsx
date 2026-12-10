import type { ReactNode } from "react";
import styles from "./Form.module.css";

/** Plain-language messages keyed by server error code. Built from Site text by the page. */
export type ErrorLabels = Record<string, string>;
const msg = (labels: ErrorLabels, code?: string) => (code ? (labels[code] ?? labels.required ?? "") : "");

type Base = { name: string; label: string; hint?: string; required?: boolean; requiredLabel?: string; error?: string; errors: ErrorLabels };

function Wrap({ id, label, hint, required, requiredLabel, error, errors, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}{required && <span className={styles.req} aria-label={requiredLabel}>*</span>}</label>
      {hint && <div className={styles.hint} id={`${id}-hint`}>{hint}</div>}
      {children}
      {error && <div className={styles.error} id={`${id}-err`} role="alert">{msg(errors, error)}</div>}
    </div>
  );
}
const describedBy = (id: string, hint?: string, error?: string) => [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;

export function TextField(p: Base & { type?: "text" | "email" | "url"; autoComplete?: string; maxLength?: number; defaultValue?: string }) {
  const id = `f-${p.name}`;
  return (
    <Wrap {...p} id={id}>
      <input className={styles.input} id={id} name={p.name} type={p.type ?? "text"} autoComplete={p.autoComplete ?? "off"} maxLength={p.maxLength} defaultValue={p.defaultValue}
        aria-invalid={p.error ? true : undefined} aria-describedby={describedBy(id, p.hint, p.error)} aria-required={p.required || undefined} />
    </Wrap>
  );
}

export function AreaField(p: Base & { maxLength?: number; onInput?: (v: string) => void; footer?: ReactNode; rows?: number }) {
  const id = `f-${p.name}`;
  return (
    <Wrap {...p} id={id}>
      <textarea className={styles.area} id={id} name={p.name} rows={p.rows ?? 7} maxLength={p.maxLength} onInput={(e) => p.onInput?.(e.currentTarget.value)}
        aria-invalid={p.error ? true : undefined} aria-describedby={describedBy(id, p.hint, p.error)} aria-required={p.required || undefined} />
      {p.footer}
    </Wrap>
  );
}

export function SelectField(p: Base & { options: { value: string; label: string }[]; value?: string; onChange?: (v: string) => void; defaultValue?: string }) {
  const id = `f-${p.name}`;
  return (
    <Wrap {...p} id={id}>
      <select className={styles.select} id={id} name={p.name} value={p.value} defaultValue={p.value === undefined ? (p.defaultValue ?? "") : undefined}
        onChange={p.onChange ? (e) => p.onChange?.(e.currentTarget.value) : undefined}
        aria-invalid={p.error ? true : undefined} aria-describedby={describedBy(id, p.hint, p.error)} aria-required={p.required || undefined}>
        {p.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

export function RadioCards(p: { name: string; legend: string; options: { value: string; title: string; text: string }[]; value: string; onChange: (v: string) => void; error?: string; errors: ErrorLabels; note?: string }) {
  const id = `f-${p.name}`;
  return (
    <fieldset className={styles.field} aria-describedby={describedBy(id, p.note, p.error)}>
      <legend className={styles.legend}>{p.legend}</legend>
      {p.note && <div className={styles.hint} id={`${id}-hint`}>{p.note}</div>}
      <div className={styles.radios}>
        {p.options.map((o) => (
          <label key={o.value} className={styles.radio}>
            <input type="radio" name={p.name} value={o.value} checked={p.value === o.value} onChange={() => p.onChange(o.value)} />
            <span><span className={styles.radioTitle}>{o.title}</span><span className={styles.radioText} style={{ display: "block" }}>{o.text}</span></span>
          </label>
        ))}
      </div>
      {p.error && <div className={styles.error} id={`${id}-err`} role="alert">{msg(p.errors, p.error)}</div>}
    </fieldset>
  );
}

export function CheckField(p: { name: string; label: ReactNode; error?: string; errors: ErrorLabels }) {
  const id = `f-${p.name}`;
  return (
    <div className={styles.field}>
      <label className={styles.check} htmlFor={id}>
        <input id={id} name={p.name} type="checkbox" aria-invalid={p.error ? true : undefined} aria-describedby={p.error ? `${id}-err` : undefined} />
        <span>{p.label}</span>
      </label>
      {p.error && <div className={styles.error} id={`${id}-err`} role="alert">{msg(p.errors, p.error)}</div>}
    </div>
  );
}

/** Hidden trap for bots. Real people never see or reach it. */
export function Honeypot({ label }: { label: string }) {
  return (
    <div className={styles.trap} aria-hidden="true">
      <label>{label}<input type="text" name="website_url" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
    </div>
  );
}

export function ErrorSummary({ heading, items, general }: { heading: string; items: { id: string; text: string }[]; general?: string }) {
  if (!items.length && !general) return null;
  return (
    <div className={styles.summary} role="alert" tabIndex={-1} id="form-errors">
      <h2>{heading}</h2>
      {general && <p>{general}</p>}
      {items.length > 0 && <ul>{items.map((i) => <li key={i.id}><a href={`#${i.id}`}>{i.text}</a></li>)}</ul>}
    </div>
  );
}

export { styles as formStyles };
