import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticlePage } from "../../../components/ArticlePage/ArticlePage";
import { WorkView } from "../../../components/Branch/WorkView";
import { CollectionView } from "../../../components/Branch/CollectionView";
import { HomeView } from "../../../components/Home/HomeView";
import { PaperPage } from "../../../components/PaperPage/PaperPage";
import { getArticle, getPaper } from "../../../lib/content/repo";
import { getCollection, getCreativeWork } from "../../../lib/content/works";
import { openPreview, PREVIEW_COOKIE } from "../../../lib/sanity/preview";
import { getSettings } from "../../../lib/settings/settings";
import { getText } from "../../../lib/text/site-text";
import type { PreviewScope } from "../../../lib/sanity/preview";

export const dynamic = "force-dynamic";
export const metadata = { title: "Draft preview", robots: { index: false, follow: false, noarchive: true } };

async function content(scope: PreviewScope) {
  const [t, settings] = await Promise.all([getText(), getSettings()]);
  switch (scope.type) {
    case "article": {
      const article = await getArticle("", scope);
      return article && <ArticlePage article={article} siteName={settings.siteName} t={t} />;
    }
    case "paper": {
      const paper = await getPaper("", scope);
      return paper && <PaperPage paper={paper} siteName={settings.siteName} t={t} />;
    }
    case "creativeWork": {
      const work = await getCreativeWork("", scope);
      return work && <WorkView work={work} />;
    }
    case "collection": {
      const collection = await getCollection("", scope);
      return collection && <CollectionView collection={collection} />;
    }
    case "settings": return <HomeView preview={scope} />;
  }
}

export default async function Preview() {
  const scope = await openPreview((await cookies()).get(PREVIEW_COOKIE)?.value);
  if (!scope) notFound();
  const view = await content(scope).catch(() => null);
  return (
    <>
      <p className="page page-band t-label">Draft preview · <Link href="/studio">Return to Studio</Link></p>
      {view ?? <p className="page page-band" role="status">Save the required fields in Studio and open the preview again.</p>}
    </>
  );
}
