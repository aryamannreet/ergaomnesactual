import type { SiteTextKey } from "./defaults";
import type { TextFn } from "./site-text";

/** Pull a fixed set of Site text keys into a plain object that can be passed to client components. */
export function pickText<K extends SiteTextKey>(t: TextFn, keys: readonly K[]): Record<K, string> {
  return Object.fromEntries(keys.map((k) => [k, t(k)])) as Record<K, string>;
}

/** Plain-language error messages keyed by the server's error codes. */
export function errorLabels(t: TextFn): Record<string, string> {
  return {
    required: t("form.error.required"), email: t("form.error.email"), tooShort: t("form.error.tooShort"), tooLong: t("form.error.tooLong"),
    tooManyWords: t("form.error.tooManyWords"), choose: t("form.error.choose"), consent: t("form.error.consent"), penName: t("form.error.penName"),
  };
}

/** Top-level (non-field) failures. */
export function formErrorLabels(t: TextFn): Record<string, string> {
  return { unavailable: t("form.error.unavailable"), rejected: t("form.error.rejected"), rateLimited: t("form.error.rateLimited"), challenge: t("form.error.challenge"), topicTaken: t("form.error.topicTaken"), invalid: t("form.errorSummary"), notFound: t("status.notFound"), locked: t("status.creditLocked") };
}
