"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChallengeText } from "./FormText";
import styles from "./Form.module.css";

/**
 * Cloudflare Turnstile widget. It puts its token in a hidden field named cf_turnstile_token, which the
 * form collects with the other fields. The server verifies it (src/lib/security/turnstile.ts).
 * With no site key (local development) nothing renders and the server skips the check outside production.
 * The script is the only third-party script on the site and is allowed in the CSP by origin.
 *
 * Status is reported through `onStatus`: "pending" (no valid token yet), "ready" (a token exists) or "failed"
 * (the widget could not run, for example a hostname that is not allowed for the site key). On failure the widget
 * is removed so it stops retrying, and a short inline message replaces Cloudflare's own error.
 */
export type ChallengeStatus = "pending" | "ready" | "failed";
type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
declare global { interface Window { turnstile?: Api } }

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
/** True when a site key is configured, so forms know whether to wait for a token. */
export const CHALLENGE_ENABLED = SITE_KEY !== "";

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

export function Challenge({ state, onStatus }: { state: "idle" | "sending" | "done" | "error"; onStatus?: (status: ChallengeStatus) => void }) {
  const text = useChallengeText();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [status, setStatusState] = useState<ChallengeStatus>("pending");
  const [expired, setExpired] = useState(false);
  const report = useRef(onStatus);
  useEffect(() => { report.current = onStatus; });

  const setStatus = useCallback((next: ChallengeStatus) => { setStatusState(next); report.current?.(next); }, []);

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    let cancelled = false;
    const stop = () => { if (widget.current) window.turnstile?.remove(widget.current); widget.current = null; };
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widget.current = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          "response-field-name": "cf_turnstile_token",
          theme: "auto",
          appearance: "always",
          // Never loop: a configuration error (such as 110200) will not fix itself.
          retry: "never",
          callback: () => { setExpired(false); setStatus("ready"); },
          "expired-callback": () => { setExpired(true); setStatus("pending"); },
          "timeout-callback": () => { setExpired(true); setStatus("pending"); },
          // Returning true tells Turnstile the error is handled, so it is not raised as an uncaught error.
          "error-callback": () => { stop(); setStatus("failed"); return true; },
        });
      })
      .catch(() => setStatus("failed"));
    return () => { cancelled = true; stop(); };
  }, [setStatus]);

  // A token works once. After any failed submit, ask for a fresh one.
  useEffect(() => {
    if (state === "error" && widget.current && status === "ready") { window.turnstile?.reset(widget.current); setStatus("pending"); }
  }, [state, status, setStatus]);

  if (!SITE_KEY) return null;
  return (
    <div className={styles.challenge}>
      <div className={styles.label} id="challenge-label">{text.label}</div>
      <div ref={box} className={styles.challengeBox} hidden={status === "failed"} aria-labelledby="challenge-label" />
      {status === "failed" && <div className={styles.error} role="alert">{text.failed}</div>}
      {status !== "failed" && expired && <div className={styles.hint} role="status">{text.expired}</div>}
    </div>
  );
}
