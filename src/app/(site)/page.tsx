import { HomeView } from "../../components/Home/HomeView";
import { getSettings } from "../../lib/settings/settings";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/feed.xml", title: settings.siteName }] } },
  };
}

export default function Home() {
  return <HomeView />;
}
