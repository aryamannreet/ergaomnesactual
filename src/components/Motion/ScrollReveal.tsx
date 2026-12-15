"use client";

import { useEffect } from "react";

/**
 * Scroll reveals (motion.md: "once only"). Cards marked data-reveal that start below the fold wait a few
 * pixels lower, then settle into place the first time they scroll into view, 80ms apart within a row.
 * Nothing is hidden: no opacity, and without JavaScript or under reduced motion everything is simply in place.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    const items = [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    if (!items.length) return;
    items.forEach((el) => el.setAttribute("data-reveal", "wait"));
    const show = (el: HTMLElement, delay: number) => {
      el.style.setProperty("--reveal-delay", `${delay}ms`);
      el.setAttribute("data-reveal", "in");
      io.unobserve(el);
      waiting.delete(el);
    };
    const waiting = new Set(items);
    const io = new IntersectionObserver((entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort((x, y) => x.boundingClientRect.left - y.boundingClientRect.left)
        .forEach((e, i) => show(e.target as HTMLElement, Math.min(i, 5) * 80));
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    items.forEach((el) => io.observe(el));
    // Cards the reader jumped past (anchor link, End key) never intersect: put them in place at once.
    let frame = 0;
    const sweep = () => {
      frame = 0;
      waiting.forEach((el) => { if (el.getBoundingClientRect().bottom < 0) show(el, 0); });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(sweep); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, []);
  return null;
}
