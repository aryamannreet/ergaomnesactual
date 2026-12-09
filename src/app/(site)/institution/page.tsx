import type { Metadata } from "next";
import { InstitutionDirectory } from "../../../components/Institution/Directory";
import { absoluteUrl } from "../../../lib/site-url";
import { getText } from "../../../lib/text/site-text";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("institution.title"), description: t("institution.lede"), alternates: { canonical: absoluteUrl("/institution") } };
}

export default async function Institution() {
  return <InstitutionDirectory t={await getText()} />;
}
