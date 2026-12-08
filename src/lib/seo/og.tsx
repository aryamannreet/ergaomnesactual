import { ImageResponse } from "next/og";
import tokens from "../../../design/tokens.json";
import { OG_SIZE } from "./og-constants";

/**
 * Open Graph card renderer (1200 x 630). Colors come from design/tokens.json (Concrete theme), never typed here.
 * It receives plain display strings only (title, kicker, byline): it cannot reach the identity vault, and anonymous
 * pieces are passed the anonymous label by the caller, so no real name can appear on a card.
 * Font: the default sans of next/og, set heavy. Archivo Black is not embedded (that needs a font file added to the
 * project, see DEPLOY.md "Optional polish").
 */
export { OG_SIZE, OG_CONTENT_TYPE, SHARE_CACHE } from "./og-constants";

type Token = { name: string; value: { light: string; dark: string } };
const color = (name: string) => {
  const t = (tokens.color.tokens as Token[]).find((x) => x.name === name);
  if (!t) throw new Error(`Missing design token: ${name}`);
  return t.value.light;
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export type OgInput = { siteName: string; title: string; kicker?: string; byline?: string; footer?: string };

export function renderOg({ siteName, title, kicker, byline, footer }: OgInput, headers: Record<string, string> = {}) {
  const ink = color("ink");
  const text = clip(title.trim(), 150);
  const size = text.length > 100 ? 52 : text.length > 60 ? 64 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: color("ground"), padding: 48 }}>
        <div style={{ position: "relative", display: "flex", flex: 1 }}>
          {/* Hard offset shadow, red, as in the site's cards */}
          <div style={{ position: "absolute", top: 16, left: 16, right: -16, bottom: -16, background: color("red"), display: "flex" }} />
          <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, background: color("surface"), border: `8px solid ${ink}`, padding: 48, color: ink }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", fontSize: 32, fontWeight: 800, letterSpacing: -0.5 }}>
                <div style={{ width: 28, height: 28, background: color("red"), marginRight: 16, display: "flex" }} />
                {siteName}
              </div>
              {kicker ? <div style={{ display: "flex", background: color("mark"), color: color("on-mark"), fontSize: 24, fontWeight: 800, padding: "8px 18px", letterSpacing: 2, textTransform: "uppercase" }}>{kicker}</div> : null}
            </div>
            <div style={{ display: "flex", fontSize: size, lineHeight: 1.05, fontWeight: 900, letterSpacing: -2 }}>{text}</div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: color("ink-muted") }}>
              <div style={{ display: "flex" }}>{byline ? clip(byline, 70) : ""}</div>
              <div style={{ display: "flex" }}>{footer ?? ""}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, headers },
  );
}
