import Link from "next/link";
import { LogoMark } from "../Logo/Logo";
import { NavLinks, type NavItem } from "./NavLinks";
import { Ticker, type TickerItemView } from "./Ticker";
import styles from "./Masthead.module.css";

export type MastheadLabels = { home: string; nav: string; tickerRegion: string; tickerKeyword: string; pause: string; play: string };

export function Masthead({ siteName, nav, ticker, labels }: { siteName: string; nav: NavItem[]; ticker: TickerItemView[]; labels: MastheadLabels }) {
  return (
    <header>
      <div className={styles.bar}>
        <Link href="/" className={styles.brand} aria-label={labels.home}>
          <LogoMark />
          <span>{siteName}</span>
        </Link>
        <NavLinks items={nav} label={labels.nav} />
      </div>
      <Ticker items={ticker} keyword={labels.tickerKeyword} region={labels.tickerRegion} pauseLabel={labels.pause} playLabel={labels.play} />
    </header>
  );
}
