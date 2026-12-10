import type { Metadata } from "next";
import { WriteForUsPage } from "../../../../components/WriteForUs/WriteForUsPage";
import { getSections, getWantedTopics } from "../../../../lib/content/repo";
import { vaultAvailable } from "../../../../lib/identity/available";
import { pitchStore } from "../../../../lib/pitch/store";
import { getSettings } from "../../../../lib/settings/settings";
import { getText } from "../../../../lib/text/site-text";
import { absoluteUrl } from "../../../../lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("wfu.title"), description: t("wfu.lede"), alternates: { canonical: absoluteUrl("/publications/contribute") } };
}

export default async function Page() {
  const [t, settings, sections, topics] = await Promise.all([getText(), getSettings(), getSections(), getWantedTopics()]);
  const canSubmit = pitchStore() !== null && vaultAvailable();
  return <WriteForUsPage t={t} settings={settings} sections={sections} topics={topics} canSubmit={canSubmit} />;
}
