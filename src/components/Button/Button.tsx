"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { isExternal, safeHref } from "../../lib/safe/href";
import styles from "./Button.module.css";

export type ButtonKind = "default" | "accent" | "ghost";
export type ButtonSize = "s" | "m" | "l";

type Common = {
  kind?: ButtonKind;
  size?: ButtonSize;
  /** Adds the sliding arrow. */
  arrow?: boolean;
  children: ReactNode;
};
type AsButton = Common & { href?: undefined; loading?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;
type AsLink = Common & { href: string; loading?: undefined } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "href">;
export type ButtonProps = AsButton | AsLink;

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export function Button(props: ButtonProps) {
  const { kind = "default", size = "m", arrow, children, ...rest } = props;
  const className = cx(styles.btn, kind === "accent" && styles.accent, kind === "ghost" && styles.ghost, size === "s" && styles.s, size === "l" && styles.l);
  const content = (
    <>
      {children}
      {arrow && <span className={styles.arrow} aria-hidden="true">→</span>}
    </>
  );

  if (props.href !== undefined) {
    const { href: rawHref, loading: _l, ...anchor } = rest as Omit<AsLink, keyof Common>;
    const href = safeHref(rawHref);
    if (isExternal(href)) {
      return <a {...anchor} href={href} className={className} rel="noopener noreferrer">{content}</a>;
    }
    return <Link {...anchor} href={href} className={className}>{content}</Link>;
  }

  const { loading, type = "button", disabled, onClick, ...button } = rest as Omit<AsButton, keyof Common>;
  // While loading the button keeps its kind's look (the yellow bar shows progress) but ignores clicks.
  return (
    <button
      {...button}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cx(className, loading && styles.loading)}
    >
      {content}
    </button>
  );
}

export function TextLink({ href, children, arrow = true }: { href: string; children: ReactNode; arrow?: boolean }) {
  const safe = safeHref(href);
  const inner = (
    <>
      {children}
      {arrow && <span className={styles.arrow} aria-hidden="true">→</span>}
    </>
  );
  return isExternal(safe) ? (
    <a href={safe} className={styles.link} rel="noopener noreferrer">{inner}</a>
  ) : (
    <Link href={safe} className={styles.link}>{inner}</Link>
  );
}

/** Square icon button. `label` is required: it is the accessible name. */
export function IconButton({ label, children, ...rest }: { label: string; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">) {
  return (
    <button type="button" {...rest} aria-label={label} className={styles.square}>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
