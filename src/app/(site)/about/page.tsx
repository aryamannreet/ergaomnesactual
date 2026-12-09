import type { Metadata } from "next";
import { AboutPage } from "../../../components/About/AboutPage";
import { ABOUT_HERO } from "../../../content/about";
import { absoluteUrl } from "../../../lib/site-url";
import { getText } from "../../../lib/text/site-text";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("about.tag"), description: ABOUT_HERO.lede, alternates: { canonical: absoluteUrl("/about") } };
}

export default async function About() {
  return <AboutPage t={await getText()} />;
}
