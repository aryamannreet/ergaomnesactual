import type { Metadata } from "next";
import { PublicationsIndex } from "../../../components/WritingIndex/PublicationsIndex";
import { getText } from "../../../lib/text/site-text";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getText();
  return { title: t("publications.title"), description: t("publications.intro"), alternates: { canonical: "/publications" } };
}

export default function PublicationsPage() {
  return <PublicationsIndex />;
}
