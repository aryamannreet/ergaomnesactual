import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { generateTokensCss, type Tokens } from "../../scripts/tokens-css";

const tokens = JSON.parse(readFileSync("design/tokens.json", "utf8")) as Tokens;
const generated = generateTokensCss(tokens);

/** `--name: value;` pairs per block, comments and face-var wrapper removed. */
function props(css: string): Map<string, string> {
  const map = new Map<string, string>();
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/var\(--face-\w+, ("[^"]+")\)/g, "$1");
  let block = "";
  for (const chunk of stripped.split("}")) {
    const [sel, body] = chunk.split("{");
    if (body === undefined) continue;
    block = sel.trim().startsWith("[data-theme=\"dark\"]") ? "dark:" : "";
    for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) map.set(block + m[1], m[2].trim().replace(/\s+/g, " "));
  }
  return map;
}

describe("tokens.generated.css", () => {
  it("contains every custom property and value from the shipped design/tokens.css", () => {
    const shipped = props(readFileSync("design/tokens.css", "utf8"));
    const gen = props(generated);
    for (const [k, v] of shipped) expect(gen.get(k), k).toBe(v);
  });
  it("adds the approved h4 style", () => {
    expect(generated).toContain("--text-h4: 400 20px/24px");
  });
  it("is up to date on disk", () => {
    expect(readFileSync("src/styles/tokens.generated.css", "utf8")).toBe(generated);
  });
});
