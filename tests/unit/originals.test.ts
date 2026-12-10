import { describe, expect, it } from "vitest";
import { clock, motifBars, peaksToBars, toEmbedUrl } from "../../src/lib/originals/embed";
import { MEDIUMS, MEDIUM_SLUGS, originalsPath, resolveMedium } from "../../src/lib/originals/mediums";
import { breadcrumbJsonLd, originalsTitle, workJsonLd } from "../../src/lib/originals/seo";
import { countByMedium, formatRuntime, sortNewest } from "../../src/lib/originals/works";

describe("medium config", () => {
  it("defines the eight mediums with fixed slugs", () => {
    expect(MEDIUM_SLUGS).toEqual(["writing", "research", "photography", "film", "sound", "visual-art", "design", "experimental"]);
    expect(MEDIUMS.every((m) => m.label && m.description && m.template && m.motif)).toBe(true);
  });
  it("resolves by medium reference, then alias, then type or format", () => {
    expect(resolveMedium("film", "audio")).toBe("film");
    expect(resolveMedium("audio", "film")).toBe("sound");
    expect(resolveMedium(null, "paper")).toBe("research");
    expect(resolveMedium("unknown-thing", "multidisciplinary")).toBe("experimental");
    expect(resolveMedium(undefined, "nonsense")).toBe("experimental");
  });
  it("builds canonical paths", () => {
    expect(originalsPath()).toBe("/originals");
    expect(originalsPath("sound", "x")).toBe("/originals/sound/x");
  });
});

describe("works helpers", () => {
  it("sorts newest first and counts only mediums that have works", () => {
    const items = [{ publishedAt: "2025-01-01", medium: "film" as const }, { publishedAt: "2026-01-01", medium: "sound" as const }, { publishedAt: "2024-01-01", medium: "film" as const }];
    expect(sortNewest(items)[0].medium).toBe("sound");
    expect(countByMedium(items).map((m) => [m.slug, m.count])).toEqual([["film", 2], ["sound", 1]]);
    expect(countByMedium([])).toEqual([]);
  });
  it("formats runtimes including two-hour files", () => {
    expect(formatRuntime(7200)).toBe("2:00:00");
    expect(formatRuntime(75)).toBe("1:15");
    expect(formatRuntime(undefined)).toBeUndefined();
  });
});

describe("embeds and player helpers", () => {
  it("only produces privacy-enhanced embed addresses on the allow-list", () => {
    expect(toEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(toEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(toEmbedUrl("https://vimeo.com/123456")).toBe("https://player.vimeo.com/video/123456?dnt=1");
    expect(toEmbedUrl("http://youtu.be/dQw4w9WgXcQ")).toBeNull();
    expect(toEmbedUrl("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(toEmbedUrl("javascript:alert(1)")).toBeNull();
  });
  it("formats clock time and builds stable bars", () => {
    expect(clock(3661)).toBe("1:01:01");
    expect(clock(Number.NaN)).toBe("0:00");
    expect(motifBars("a")).toEqual(motifBars("a"));
    expect(peaksToBars([0, 1, 0.5, 0.25], 4)).toHaveLength(4);
    expect(peaksToBars([])).toEqual([]);
  });
});

describe("originals SEO", () => {
  it("titles and structured data follow the brief", () => {
    expect(originalsTitle("Work", "Film")).toBe("Work · Film · Erga Omnes Originals");
    const film = workJsonLd({ title: "T", path: "/originals/film/t", medium: "film", duration: 90 }) as Record<string, unknown>;
    expect(film["@type"]).toBe("VideoObject");
    expect((film.author as Record<string, unknown>).sameAs).toEqual(["https://aryamannreet.in"]);
    expect(workJsonLd({ title: "T", path: "/x", medium: "sound" })["@type"]).toBe("AudioObject");
    expect(workJsonLd({ title: "T", path: "/x", medium: "writing" })["@type"]).toBe("Article");
    expect(workJsonLd({ title: "T", path: "/x", medium: "design" })["@type"]).toBe("CreativeWork");
    expect(workJsonLd({ title: "T", path: "/x", medium: "photography", images: ["a", "b"] })["@type"]).toBe("ImageGallery");
    const crumbs = breadcrumbJsonLd([["Originals", "/originals"], ["Film", "/originals/film"]]) as { itemListElement: { position: number }[] };
    expect(crumbs.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
});
