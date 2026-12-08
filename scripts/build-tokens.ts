import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { generateTokensCss, type Tokens } from "./tokens-css";

const root = resolve(import.meta.dirname, "..");
const source = resolve(root, "design/tokens.json");
const target = resolve(root, "src/styles/tokens.generated.css");

const tokens = JSON.parse(readFileSync(source, "utf8")) as Tokens;
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, generateTokensCss(tokens));
console.log(`tokens: wrote ${target}`);
