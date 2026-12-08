/** Embeds are allowed only from these hosts (privacy-friendly player domains). Add the same hosts to the CSP frame-src in Stage 5. */
export const EMBED_HOSTS = ["www.youtube-nocookie.com", "player.vimeo.com"] as const;

export function embedAllowed(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (EMBED_HOSTS as readonly string[]).includes(u.hostname);
  } catch {
    return false;
  }
}
