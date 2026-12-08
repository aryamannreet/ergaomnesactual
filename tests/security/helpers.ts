import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export const ROOT = join(__dirname, "..", "..");
export function walk(dir: string, filter: (p: string) => boolean = () => true): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p, filter) : filter(p) ? [p] : [];
  });
}
export const srcFiles = () => walk(join(ROOT, "src"), (p) => /\.(ts|tsx)$/.test(p));
export const rel = (p: string) => relative(ROOT, p).split("\\").join("/");
export const read = (p: string) => readFileSync(p, "utf8");
