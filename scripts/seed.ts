/**
 * Writes seed/sample.ndjson from the fake sample records used in development and tests.
 * Import into a THROWAWAY dataset only:  bunx sanity dataset import seed/sample.ndjson <dataset>
 * Never import into production. Every record is labeled fake. Not yet tried against a live dataset.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { SAMPLE_DOCS } from "../src/lib/content/fixtures";

const stripSampleImages = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(stripSampleImages);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("sampleUrl" in o) return undefined; // sample pictures are not real Sanity assets
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, stripSampleImages(x)]).filter(([, x]) => x !== undefined));
  }
  return v;
};

const docs = SAMPLE_DOCS.filter((d) => d._type !== "galleryItem") // gallery items need a real, consented upload
  .map((d) => stripSampleImages(d));

mkdirSync("seed", { recursive: true });
writeFileSync("seed/sample.ndjson", docs.map((d) => JSON.stringify(d)).join("\n") + "\n");
console.log(`Wrote ${docs.length} fake records to seed/sample.ndjson. Import into a throwaway dataset only.`);
