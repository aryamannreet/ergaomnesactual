import { CreativeCredits, DirectoryPage, WorkRows } from "./Directory";
import styles from "./Directory.module.css";
import { Figure } from "../ImageTreatment/TreatedImage";
import { PortableBody } from "../PortableBody/PortableBody";
import { BRANCHES, BRANCH_LABEL } from "../../lib/content/branch";
import { COLLECTION_ORDER } from "../../lib/content/formats";
import { Fragment } from "react";
import { getCollection, getPublicWorks } from "../../lib/content/works";
import { getText } from "../../lib/text/site-text";
import { formatDate } from "../../lib/format";

export async function CollectionView({ collection }: { collection: NonNullable<Awaited<ReturnType<typeof getCollection>>> }) {
  const [works, t] = await Promise.all([getPublicWorks(), getText()]);
  const byId = new Map(works.map((work) => [work.id, work]));
  const items = collection.workIds.flatMap((id) => byId.get(id) ?? []);
  const featured = collection.featuredId ? byId.get(collection.featuredId) : undefined;
  const cover = collection.cover && <Figure image={collection.cover} priority />;
  const coverFirst = collection.composition === "art-first";

  const sections = {
    introduction: <div className={styles.flow}>
        {collection.description && <p>{collection.description}</p>}
        <PortableBody body={collection.introduction} />
      </div>,
    credits: <CreativeCredits credits={collection.creativeCredits} />,
    featured: featured && <section className={styles.section}><h2>Featured work</h2><WorkRows works={[featured]} anonymous={t("credit.anonymous")} /></section>,
    works: <section className={styles.section}>
        <h2>Works in this collection</h2>
        {collection.grouping && items.length ? BRANCHES.map((branch) => {
          const group = items.filter((work) => work.branch === branch);
          return group.length > 0 && <section key={branch} className={styles.section}><h3>{BRANCH_LABEL[branch]}</h3><WorkRows works={group} anonymous={t("credit.anonymous")} /></section>;
        }) : <WorkRows works={items} anonymous={t("credit.anonymous")} />}
      </section>,
    notes: !!collection.notes.length && <section className={styles.section}><h2>Curatorial notes</h2><PortableBody body={collection.notes} /></section>,
  };
  return (
    <DirectoryPage title={collection.title} slab={collection.coverPalette === "slab"} editorial={collection.headline === "editorial"} description={coverFirst ? undefined : collection.premise} eyebrow={[t("collections.title"), collection.identifier].filter(Boolean).join(" / ")}>
      {coverFirst && cover}
      {coverFirst && <p className="t-lede">{collection.premise}</p>}
      <p className="t-label">{[formatDate(collection.releaseDate), collection.ongoing ? "Ongoing collection" : ""].filter(Boolean).join(" / ")}</p>
      {!coverFirst && cover}
      {[...new Set(collection.sectionOrder ?? COLLECTION_ORDER)].map((key) => <Fragment key={key}>{sections[key]}</Fragment>)}
    </DirectoryPage>
  );
}
