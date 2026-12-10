/** WCAG contrast ratios for the Originals palette. Run: bun scripts/originals-contrast.ts */
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs: [string, string, string, number][] = [
  ["ink on ground", "#0a0a0a", "#e4e1da", 7], ["ink on surface", "#0a0a0a", "#f5f3ee", 7], ["ink on accent (cyan)", "#0a0a0a", "#1bc3d6", 7],
  ["white on highlight (blue)", "#ffffff", "#1900ff", 4.5], ["ink-muted on ground", "#4a4a46", "#e4e1da", 7], ["ink-muted on surface", "#4a4a46", "#f5f3ee", 7],
  ["ink-muted on slab", "#4a4a46", "#cfccc4", 4.5], ["ground on ink (ticker)", "#e4e1da", "#0a0a0a", 7], ["accent on ink (ticker keyword)", "#1bc3d6", "#0a0a0a", 7],
];
for (const [name, fg, bg, target] of pairs) { const r = ratio(fg, bg); console.log(`${r.toFixed(2).padStart(6)}:1  ${r >= 7 ? "AAA" : r >= 4.5 ? "AA " : "FAIL"}  (target ${target}:1)  ${name}`); }
