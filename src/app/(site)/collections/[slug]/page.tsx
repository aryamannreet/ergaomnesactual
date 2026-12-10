import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CollectionView } from "../../../../components/Branch/CollectionView";
import { getCollection } from "../../../../lib/content/works";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return {};
  return {
    title: collection.seoTitle || collection.title, description: collection.seoDescription || collection.premise,
    alternates: { canonical: `/collections/${collection.slug}` },
    ...(collection.cover && { openGraph: { images: [{ url: collection.cover.url, alt: collection.cover.alt }] } }),
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();
  if (collection.slug !== slug) permanentRedirect(`/collections/${collection.slug}`);
  return <CollectionView collection={collection} />;
}
