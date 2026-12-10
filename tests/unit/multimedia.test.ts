import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorkView } from "../../src/components/Branch/WorkView";

type Work = Parameters<typeof WorkView>[0]["work"];
const release = (fields: Partial<Work>): Work => ({
  id: "test-media", slug: "test-media", href: "/works/test-media", title: "Media fixture",
  description: "Template verification", branch: "originals", format: "film", publishedAt: "2026-12-10T00:00:00Z",
  section: null, medium: null, cover: null, featured: false, tags: [], creativeCredits: [], credits: [], images: [],
  body: [], transcript: [], video: undefined, audio: undefined, captions: undefined, captionLanguage: "en", externalUrl: undefined,
  duration: undefined, dimensions: undefined, trackInfo: undefined, licence: undefined, seoTitle: undefined, seoDescription: undefined,
  place: undefined, year: undefined, camera: undefined, role: undefined, series: undefined, videoUrl: undefined, tools: [], sources: [], peaks: [], poster: null,
  ...fields,
});

describe("creative work templates", () => {
  it("renders captioned film with native controls and omits film when its captions are unavailable", async () => {
    const video = "https://cdn.sanity.io/files/project/test/video.mp4";
    const captions = "https://cdn.sanity.io/files/project/test/captions.vtt";
    const html = renderToStaticMarkup(await WorkView({ work: release({ video, captions }) }));
    expect(html).toMatch(/<video[^>]*controls/);
    expect(html).toMatch(/<track[^>]*kind="captions"/);
    expect(html).not.toMatch(/autoplay/i);
    expect(renderToStaticMarkup(await WorkView({ work: release({ video }) }))).not.toContain("<video");
  });

  it("renders native audio controls and declines executable experience URLs", async () => {
    const audio = "https://cdn.sanity.io/files/project/test/audio.mp3";
    const html = renderToStaticMarkup(await WorkView({ work: release({ audio, externalUrl: "javascript:alert(1)" }) }));
    expect(html).toMatch(/<audio[^>]*controls/);
    expect(html).not.toMatch(/autoplay|javascript:/i);
  });
});
