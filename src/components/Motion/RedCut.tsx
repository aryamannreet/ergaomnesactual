"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./RedCut.module.css";

type Phase = "idle" | "in" | "hold" | "out";
const HALF = 320; // the cut is 640ms: half to cover, half to clear (motion.md)

const sectionOf = (path: string) => path.split("/")[1] || "home";

/**
 * The red cut (motion.md signature move 8): a full-height red block slides across, the new page is put
 * underneath, and the block exits. It runs only when a click moves between top-level sections, never for
 * links within a section, back/forward, new tabs or hash links, and never under reduced motion.
 */
export function RedCut() {
  const router = useRouter();
  const path = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const pathRef = useRef(path);
  const timers = useRef(new Set<number>());

  const go = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  const after = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
    return id;
  };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current.clear(); };
  const finish = () => { go("out"); after(() => go("idle"), HALF); };

  // The new page has arrived: let the block leave.
  useEffect(() => {
    pathRef.current = path;
    if (phaseRef.current === "hold") { clear(); after(finish, 0); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || phaseRef.current !== "idle") return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || sectionOf(url.pathname) === sectionOf(pathRef.current)) return;
      e.preventDefault();
      e.stopPropagation();
      go("in");
      after(() => {
        go("hold");
        router.push(url.pathname + url.search + url.hash);
        after(finish, 4000); // if the page is slow or the route fails, never leave the screen covered
      }, HALF);
    };
    document.addEventListener("click", onClick, true);
    const pending = timers.current;
    return () => { document.removeEventListener("click", onClick, true); pending.forEach(clearTimeout); pending.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return <div className={styles.cut} data-phase={phase} aria-hidden="true" />;
}
