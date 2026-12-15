import type { Metadata } from "next";
import { Archivo_Black, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import "../../styles/tokens.generated.css";
import "../../styles/base.css";
import { getSettings } from "../../lib/settings/settings";
import { getText } from "../../lib/text/site-text";
import { SITE_URL } from "../../lib/site-url";
import { OG_SIZE } from "../../lib/seo/og-constants";
import { getTicker } from "../../lib/ticker";
import { Masthead } from "../../components/Masthead/Masthead";
import { Footer } from "../../components/Footer/Footer";
import { ThemeToggle } from "../../components/ThemeToggle/ThemeToggle";
import { RedCut } from "../../components/Motion/RedCut";
import { FormText } from "../../components/forms/FormText";

const display = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--face-display", display: "swap" });
const serif = Source_Serif_4({ weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--face-serif", display: "swap" });
const mono = JetBrains_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--face-mono", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    // Makes relative image and canonical URLs absolute, using the public site address (NEXT_PUBLIC_SITE_URL).
    metadataBase: new URL(SITE_URL),
    title: { default: s.siteName, template: `%s | ${s.siteName}` },
    description: s.tagline || undefined,
    alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: s.siteName }] } },
    openGraph: { siteName: s.siteName, type: "website", locale: "en_GB", images: [{ url: "/og", width: OG_SIZE.width, height: OG_SIZE.height, alt: s.siteName }] },
    twitter: { card: "summary_large_image", images: [{ url: "/og", alt: s.siteName }] },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, t, ticker] = await Promise.all([getSettings(), getText(), getTicker()]);
  return (
    <html lang="en" data-theme={s.defaultTheme} className={`${display.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Same-origin file, not inline: the CSP needs no exception for it. Reads data-theme set above. */}
        {/* Deliberately synchronous: it must run before first paint so the theme does not flash. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body>
        <a className="skip-link" href="#main">{t("a11y.skipToContent")}</a>
        <Masthead
          siteName={s.siteName}
          nav={s.header}
          ticker={ticker}
          labels={{ home: t("a11y.homeLink"), nav: t("a11y.mainNavigation"), tickerRegion: t("a11y.tickerRegion"), pause: t("ticker.pause"), play: t("ticker.play") }}
        />
        <FormText challenge={{ label: t("form.challenge.label"), loading: t("form.challenge.loading"), failed: t("form.challenge.failed"), expired: t("form.challenge.expired") }}>
          <main id="main" tabIndex={-1}>{children}</main>
        </FormText>
        <RedCut />
        <Footer
          siteName={s.siteName}
          tagline={s.tagline}
          text={s.footerText}
          links={s.footerLinks}
          groups={s.footerGroups}
          social={s.socialLinks}
          labels={{ nav: t("a11y.footerNavigation"), social: t("a11y.socialLinks"), copyright: t("footer.copyright", { year: new Date().getFullYear(), siteName: s.siteName }), note: t("footer.foundedBy"), legal: t("footer.legal") }}
        />
        <div className="page" data-theme-toggle="" style={{ paddingBlock: "var(--space-4)" }}>
          <ThemeToggle label={t("theme.label")} concrete={t("theme.concrete")} night={t("theme.night")} initial={s.defaultTheme} />
        </div>
      </body>
    </html>
  );
}
