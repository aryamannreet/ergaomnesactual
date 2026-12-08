"use client";

import { useEffect, useRef, useState } from "react";
import { useChallengeText } from "./FormText";
import styles from "./Form.module.css";

/**
 * Cloudflare Turnstile widget. It puts its token in a hidden field named cf_turnstile_token, which the
 * form collects with the other fields. The server verifies it (src/lib/security/turnstile.ts).
 * With no site key (local development) nothing renders and the server skips the check outside production.
 * The script is the only third-party script on the site and is allowed in the CSP by origin.
 */
type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
declare global { interface Window { turnstile?: Api } }

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    const el = existing ?? Object.assign(document.createElement("script"), { src: SRC, async: true, defer: true });
    el.addEventListener("load", () => resolve());
    el.addEventListener("error", () => reject(new Error("load")));
    if (!existing) document.head.appendChild(el);
  });
}

export function Challenge({ state }: { state: "idle" | "sending" | "done" | "error" }) {
  const text = useChallengeText();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widget.current = window.turnstile.render(box.current, { sitekey: SITE_KEY, "response-field-name": "cf_turnstile_token", theme: "auto", appearance: "always" });
      })
      .catch(() => setFailed(true));
    return () => { cancelled = true; if (widget.current) window.turnstile?.remove(widget.current); widget.current = null; };
  }, []);

  // A token works once. After any failed submit, ask for a fresh one.
  useEffect(() => { if (state === "error" && widget.current) window.turnstile?.reset(widget.current); }, [state]);

  if (!SITE_KEY) return null;
  return (
    <div className={styles.field}>
      <div className={styles.label} id="challenge-label">{text.label}</div>
      <div ref={box} aria-labelledby="challenge-label" />
      {failed && <div className={styles.error} role="alert">{text.failed}</div>}
    </div>
  );
}
