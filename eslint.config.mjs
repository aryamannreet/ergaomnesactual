import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "design/**", "src/styles/tokens.generated.css", "next-env.d.ts"] },
  ...nextVitals,
  ...nextTs,
  // No console output anywhere in the app: anonymity flows must not log. The single exception is the fixed-event logger.
  { files: ["src/**/*.{ts,tsx}"], rules: { "no-console": "error" } },
  { files: ["src/lib/forms/http.ts"], rules: { "no-console": "off" } },
  // Identity boundaries (also enforced by tests/security/identity-boundary.test.ts).
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/identity/**", "src/app/api/pitch/**", "src/app/(site)/pitch/**", "src/app/api/identity/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: ["**/identity/vault", "**/identity/access", "**/identity/audit", "**/identity/neon-http"], message: "Identity modules may only be imported by the pitch flow and the staff identity routes." }] }] },
  },
  {
    files: ["src/app/api/pitch/**/*.ts", "src/app/(site)/pitch/**/*.tsx"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: ["**/identity/access", "**/identity/audit", "**/identity/neon-http"], message: "The public pitch flow must never read or decrypt identities." }] }] },
  },
  {
    files: ["src/app/api/identity/**/*.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: ["**/identity/vault", "**/identity/audit", "**/identity/neon-http"], message: "Staff identity routes go through identity/access only." }] }] },
  },
  {
    rules: {
      // Rich text is structured data; raw HTML injection is banned everywhere (the theme script is now a static file).
      "react/no-danger": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
];

export default config;
