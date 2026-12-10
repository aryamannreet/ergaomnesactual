import { embedAllowed } from "../embed-hosts";

/** Turns a watch link into the provider's privacy-enhanced embed address. Returns null for anything not on the allow-list. */
export function toEmbedUrl(input?: string | null): string | null {
  if (!input) return null;
  try {
    const u = new URL(input);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");
    let out: string | null = null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const id = u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.searchParams.get("v");
      if (id && /^[\w-]{6,20}$/.test(id)) out = `https://www.youtube-nocookie.com/embed/${id}`;
    } else if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      if (/^[\w-]{6,20}$/.test(id)) out = `https://www.youtube-nocookie.com/embed/${id}`;
    } else if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) out = `https://player.vimeo.com/video/${id}?dnt=1`;
    }
    return out && embedAllowed(out) ? out : null;
  } catch { return null; }
}

export const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};

export const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

/** Decorative bars for audio with no peaks data. Deterministic per seed. */
export function motifBars(seed: string, n = 64): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return Array.from({ length: n }, () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return 15 + ((h >>> 8) % 85); });
}

/** Resamples real peaks (0..1 or any positive range) to n bar heights in percent. */
export function peaksToBars(peaks: number[], n = 64): number[] {
  if (!peaks.length) return [];
  const max = Math.max(...peaks.map(Math.abs)) || 1;
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * peaks.length) / n), b = Math.max(a + 1, Math.floor(((i + 1) * peaks.length) / n));
    const slice = peaks.slice(a, b).map(Math.abs);
    return 8 + (Math.max(...slice) / max) * 92;
  });
}
