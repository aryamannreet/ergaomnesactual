import { CreativeCredits, DirectoryPage } from "./Directory";
import styles from "./Directory.module.css";
import { Figure } from "../ImageTreatment/TreatedImage";
import { PortableBody } from "../PortableBody/PortableBody";
import { BRANCH_LABEL } from "../../lib/content/branch";
import { CREATIVE_FORMATS } from "../../lib/content/formats";
import { getCreativeWork } from "../../lib/content/works";
import { creditLine, formatDate } from "../../lib/format";
import { safeHref } from "../../lib/safe/href";
import { getText } from "../../lib/text/site-text";

const cmsFile = (url?: string) => url?.startsWith("https://cdn.sanity.io/files/") ? url : undefined;

export async function WorkView({ work }: { work: NonNullable<Awaited<ReturnType<typeof getCreativeWork>>> }) {
  const t = await getText();
  const video = cmsFile(work.video);
  const audio = cmsFile(work.audio);
  const captions = cmsFile(work.captions);
  const external = safeHref(work.externalUrl);
  const duration = work.duration ? `${Math.floor(work.duration / 60)}:${String(work.duration % 60).padStart(2, "0")}` : undefined;
  return (
    <DirectoryPage title={work.title} description={work.description} eyebrow={[BRANCH_LABEL[work.branch], CREATIVE_FORMATS[work.format], work.medium?.name, work.section?.name].filter(Boolean).join(" / ")}>
      <p className="t-label">{[creditLine(work.credits, t("credit.anonymous")), formatDate(work.publishedAt), duration, work.dimensions].filter(Boolean).join(" / ")}</p>
      <div className={styles.flow}>
        {video && captions && (
          <video crossOrigin="anonymous" controls preload="metadata" poster={work.cover?.url} src={video} className={styles.player} aria-label={work.title}>
            <track default kind="captions" srcLang={work.captionLanguage || "en"} src={captions} />
          </video>
        )}
        {(!video || !captions) && work.cover && <Figure image={work.cover} priority />}
        {video && !captions && <p>The video will be available here when captions are ready.</p>}
        {audio && <audio controls preload="none" src={audio} className={styles.player} aria-label={work.title} />}
        {work.trackInfo && <p>{work.trackInfo}</p>}
        {external.startsWith("https://") && <p><a href={external} rel="noreferrer">Open {work.format === "interactive" ? "the experience" : "the external work"} →</a></p>}
        <PortableBody body={work.body} />
        {!!work.images.length && (
          <div className={styles.media}>
            {work.images.map(({ _key, image, caption }) => image && <div key={_key}><Figure image={image} ratio="card" />{caption && <p>{caption}</p>}</div>)}
          </div>
        )}
        {!!work.transcript.length && <section aria-label="Transcript"><h2>Transcript</h2><PortableBody body={work.transcript} /></section>}
        <CreativeCredits credits={work.creativeCredits} />
        {work.licence && <p className="t-label">{work.licence}</p>}
      </div>
    </DirectoryPage>
  );
}
