"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isExternal } from "../../lib/safe/href";
import styles from "./Masthead.module.css";

export type NavItem = { label: string; href: string };

export function NavLinks({ items, label }: { items: NavItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className={styles.nav}>
      {items.map((i) => {
        if (isExternal(i.href)) return <a key={i.href + i.label} href={i.href} rel="noopener noreferrer">{i.label}</a>;
        const here = path === i.href || (i.href !== "/" && path.startsWith(i.href + "/"));
        return <Link key={i.href + i.label} href={i.href} aria-current={here ? "page" : undefined}>{i.label}</Link>;
      })}
    </nav>
  );
}
