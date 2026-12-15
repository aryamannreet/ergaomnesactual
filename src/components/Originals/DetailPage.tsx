import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "../JsonLd/JsonLd";
import { CreativeCredits } from "../Branch/Directory";
import { citationLabels } from "../ArticlePage/ArticlePage";
import { Citations } from "../Citations/Citations";
import { TreatedImage } from "../ImageTreatment/TreatedImage";
import { Notice } from "../Notice/Notice";
import { PortableBody } from "../PortableBody/PortableBody";
import { MarginSync } from "../Marginalia/MarginSync";
import { RailActions, RailContents } from "../ArticlePage/RailClient";
import { shareLabels } from "../ArticlePage/shareLabels";
import type { CiteData } from "../ArticlePage/UseIt";
import type { Analysis } from "../../lib/content/logic";
import { WorkCard } from "./WorkCard";
import { AudioPlayer } from "./media/AudioPlayer";
import { GalleryGrid, type GalleryImage } from "./media/Gallery";
import { ImageViewer } from "./media/ImageViewer";
import { ShareCite } from "./media/ShareCite";
import { VideoPlayer } from "./media/VideoPlayer";
import { toBibtex, toPlain, toRis } from "../../lib/content/cite-export";
import { blockText, headingsOf } from "../../lib/content/logic";
import type { ImageDTO, PortableBody as Body } from "../../lib/content/types";
import { formatDate, formatDateLong, isoDate } from "../../lib/format";
import { toEmbedUrl } from "../../lib/originals/embed";
import { AUTHOR, DEFAULT_LICENCE, getMedium, type MediumSlug } from "../../lib/originals/mediums";
import { breadcrumbJsonLd, workJsonLd } from "../../lib/originals/seo";
import { formatRuntime, type OriginalCard, type OriginalDetail } from "../../lib/originals/works";
import { absoluteUrl } from "../../lib/site-url";
import type { TextFn } from "../../lib/text/site-text";
import styles from "./Detail.module.css";

const cmsFile = (url?: string) => (url?.startsWith("https://cdn.sanity.io/files/") ? url : undefined);
const toImg = (i: ImageDTO, caption?: string): GalleryImage => ({ url: i.url, w: i.w, h: i.h, alt: i.alt || "", caption, credit: i.credit });
const NOTICE_LABEL = { correction: "Correction", "editors-note": "Editor’s note", disclosure: "Disclosure", disclaimer: "Disclaimer" } as const;
export const LONG_PIECE_CHARS = 12500; // about 2,500 words

const charsOf = (body: Body) => body.reduce((n, b) => n + (b._type === "block" ? blockText(b).length : 0), 0);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.section} aria-label={title}><h2>{title}</h2>{children}</section>;
}
function Facts({ rows, label }: { rows: [string, string | undefined | false | number][]; label: string }) {
  const real = rows.filter(([, v]) => v);
  if (!real.length) return null;
  return <dl className={styles.facts} aria-label={label}>{real.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
function Transcript({ body }: { body: Body }) {
  if (!body.length) return null;
  return <details className={styles.details}><summary>Transcript</summary><div><PortableBody body={body} /></div></details>;
}
function TableOfContents({ body }: { body: Body }) {
  const heads = headingsOf(body).filter((h) => h.level === 2);
  if (charsOf(body) < LONG_PIECE_CHARS || heads.length < 3) return null;
  return <nav className={styles.toc} aria-label="Contents"><p className={styles.mono}>Contents</p><ol>{heads.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol></nav>;
}

/** Design case study: each h2 section sits beside the images that follow it, alternating sides. */
function CaseStudy({ body }: { body: Body }) {
  const sections: { text: Body; media: Body }[] = [];
  let cur: { text: Body; media: Body } = { text: [], media: [] };
  for (const n of body) {
    if (n._type === "block" && n.style === "h2" && (cur.text.length || cur.media.length)) { sections.push(cur); cur = { text: [], media: [] }; }
    (n._type === "treatedImage" ? cur.media : cur.text).push(n);
  }
  if (cur.text.length || cur.media.length) sections.push(cur);
  return (
    <div className={styles.body}>
      {sections.map((s, i) => (
        <div key={i} className={styles.caseRow}>
          <div className={s.media.length ? styles.caseText : styles.prose}><PortableBody body={s.text} /></div>
          {s.media.length > 0 && <div className={styles.caseMedia}><PortableBody body={s.media} /></div>}
        </div>
      ))}
    </div>
  );
}

/** Rail (contents and cite/copy/print), reading column and margin notes, the same three columns as a Publications article. */
function ReadingLayout({ body, analysis, hasCitations, t, cite, url, title, anchorRefs }: { body: Body; analysis: Analysis; hasCitations: boolean; t: TextFn; cite: CiteData; url: string; title: string; anchorRefs?: boolean }) {
  const rail = [
    ...headingsOf(body).filter((h) => h.level === 2).map((h) => ({ id: h.id, label: h.text })),
    ...(hasCitations ? [{ id: "the-record", label: t("record.title") }] : []),
  ];
  return (
    <div className={styles.layout}>
      <aside className={styles.rail} data-print="hide">
        <div className={styles.railSticky}>
          {rail.length > 0 && <RailContents title={t("article.onThisPage")} items={rail} />}
          <RailActions title={t("article.useIt")} labels={shareLabels(t)} cite={cite} url={url} shareTitle={title} />
        </div>
      </aside>
      <div className={styles.content}>
        <MarginSync />
        <PortableBody body={body} analysis={analysis} labels={{ gloss: t("margin.gloss"), inTheGlossary: t("margin.inTheGlossary") }} anchorRefs={anchorRefs} />
      </div>
    </div>
  );
}

type Props = { detail: OriginalDetail; href: string; related: OriginalCard[]; prev?: OriginalCard; next?: OriginalCard; t: TextFn; siteName: string };

export function DetailPage({ detail, href, related, prev, next, t, siteName }: Props) {
  const medium = getMedium(detail.medium)!;
  const url = absoluteUrl(href);
  const d = detail;
  const common = d.kind === "article"
    ? { title: d.data.title, standfirst: d.data.lede, date: d.data.publishedAt, licence: undefined as string | undefined, cover: d.data.hero, credits: d.data.creativeCredits }
    : d.kind === "paper"
      ? { title: d.data.title, standfirst: d.data.abstract, date: d.data.publishedAt ?? "", licence: d.data.licence, cover: null as ImageDTO | null, credits: d.data.creativeCredits }
      : { title: d.data.title, standfirst: d.data.description, date: d.data.publishedAt, licence: d.data.licence, cover: d.data.cover, credits: d.data.creativeCredits };
  const collaborators = common.credits.filter((c) => c.name !== AUTHOR.name);

  const cite = { slug: d.kind === "article" ? d.data.canonicalSlug : d.data.slug, title: common.title, authors: [AUTHOR.name], year: common.date ? String(new Date(common.date).getUTCFullYear()) : "", siteName: `${siteName} Originals`, url };
  const citeData = { plain: toPlain(cite), bibtex: toBibtex(cite), ris: toRis(cite), fileBase: `erga-omnes-${cite.slug}` };

  let body: ReactNode = null;
  let ld: ReturnType<typeof workJsonLd>;
  let duration: number | undefined;
  let imageCount: number | undefined;

  if (d.kind === "creative") {
    const w = d.data;
    const video = cmsFile(w.video), audio = cmsFile(w.audio), captions = cmsFile(w.captions);
    const embed = toEmbedUrl(w.videoUrl);
    const gallery = w.images.flatMap((g) => (g.image ? [toImg(g.image, g.caption)] : []));
    const cover = common.cover;
    duration = w.duration; imageCount = gallery.length || undefined;
    const poster = w.poster ?? cover;
    const placed = new Set<string>();
    const piece: Record<string, () => ReactNode> = {
      hero: () => cover && <div className={styles.wide}><TreatedImage image={cover} ratio="hero" priority treatment={medium.slug === "photography" ? "mono" : undefined} sizes="(min-width: 1200px) 1200px, 100vw" /></div>,
      viewer: () => cover && <div className={styles.wide}><ImageViewer image={toImg(cover)} /></div>,
      video: () => (video || embed) && (
        <div className={styles.wide}>
          <VideoPlayer title={w.title} poster={poster && { url: poster.url, alt: poster.alt }} src={video} embed={embed ?? undefined} captions={captions ? { src: captions, lang: w.captionLanguage || "en" } : null} />
          <p className={styles.mono} style={{ marginTop: "var(--space-2)" }}>{[formatRuntime(w.duration) && `Runtime ${formatRuntime(w.duration)}`, captions ? "Captions available" : video ? "No captions yet" : undefined].filter(Boolean).join(" / ")}</p>
        </div>
      ),
      audio: () => audio && <div className={styles.wide}><AudioPlayer src={audio} title={w.title} duration={w.duration} peaks={w.peaks} seed={w.id} />{w.trackInfo && <p className={styles.licence} style={{ marginTop: "var(--space-2)" }}>{w.trackInfo}</p>}</div>,
      gallery: () => gallery.length > 0 && <div className={styles.wide}><GalleryGrid images={gallery} label={`${w.title} images`} /></div>,
      facts: () => (
        <Facts label="Details" rows={medium.slug === "photography"
          ? [["Camera", w.camera], ["Place", w.place], ["Year", w.year], ["Images", gallery.length || undefined]]
          : medium.slug === "visual-art"
            ? [["Title", w.title], ["Year", w.year], ["Medium", w.section?.name], ["Dimensions", w.dimensions], ["Series", w.series]]
            : medium.slug === "design"
              ? [["Year", w.year], ["Role", w.role], ["Tools", w.tools.join(", ")], ["Discipline", w.section?.name]]
              : [["Year", w.year], ["Place", w.place], ["Dimensions", w.dimensions], ["Series", w.series]]} />
      ),
      body: () => (medium.slug === "design" ? <CaseStudy body={w.body} /> : w.body.length > 0 && <div className={styles.prose}><TableOfContents body={w.body} /><PortableBody body={w.body} /></div>),
      sources: () => w.sources.length > 0 && <Section title="Sources"><ol>{w.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} rel="noopener noreferrer">{s.label}</a> : s.label}</li>)}</ol></Section>,
      transcript: () => <Transcript body={w.transcript} />,
      credits: () => <CreativeCredits credits={w.creativeCredits} />,
    };
    const order: Record<MediumSlug, string[]> = {
      writing: ["body", "sources", "video", "audio", "gallery", "transcript", "credits"],
      research: ["body", "sources", "video", "audio", "gallery", "transcript", "credits"],
      photography: ["hero", "gallery", "facts", "body", "video", "audio", "transcript", "credits"],
      film: ["video", "facts", "body", "hero", "audio", "gallery", "transcript", "credits"],
      sound: ["audio", "body", "hero", "video", "gallery", "transcript", "credits"],
      "visual-art": ["viewer", "facts", "gallery", "body", "video", "audio", "transcript", "credits"],
      design: ["hero", "facts", "body", "video", "audio", "gallery", "transcript", "credits"],
      experimental: ["hero", "body", "video", "audio", "gallery", "facts", "transcript", "credits"],
    };
    const keys = order[medium.slug];
    // A hero already shown by the medium's template is not repeated; the viewer and hero are the same cover.
    body = <div className={styles.body}>{keys.map((k) => { if ((k === "hero" || k === "viewer") && (placed.has("hero") || placed.has("viewer"))) return null; const out = piece[k](); if (out) placed.add(k); return <div key={k} style={{ display: "contents" }}>{out}</div>; })}</div>;
    ld = workJsonLd({ title: w.title, description: w.description, path: href, image: cover ? cover.url : undefined, date: w.publishedAt, medium: medium.slug, images: gallery.map((g) => g.url), duration: w.duration, audioUrl: audio, videoUrl: video });
  } else if (d.kind === "article") {
    const a = d.data;
    body = (
      <div className={styles.body}>
        {a.hero && <div className={styles.wide}><TreatedImage image={a.hero} ratio="hero" priority sizes="(min-width: 1200px) 1200px, 100vw" /></div>}
        {a.notices.map((n) => <div key={n._id} className={styles.prose}><Notice kind={n.kind} label={NOTICE_LABEL[n.kind]} date={n.date}>{n.text}</Notice></div>)}
        <ReadingLayout body={a.body} analysis={a.analysis} hasCitations={a.citations.length > 0} t={t} cite={citeData} url={url} title={common.title} anchorRefs />
        {a.citations.length > 0 && <div className={styles.prose}><Citations citations={a.citations} labels={citationLabels(t, a.citations.length)} backLinks /></div>}
        <CreativeCredits credits={a.creativeCredits} />
      </div>
    );
    ld = workJsonLd({ title: a.title, description: a.lede, path: href, image: a.hero?.url, date: a.publishedAt, medium: medium.slug });
  } else {
    const p = d.data;
    body = (
      <div className={styles.body}>
        <Section title="Abstract"><p>{p.abstract}</p></Section>
        {p.pdfUrl && <p className={styles.prose}><a href={p.pdfUrl} rel="noopener noreferrer">Download the paper (PDF) →</a></p>}
        <ReadingLayout body={p.body} analysis={p.analysis} hasCitations={p.citations.length > 0} t={t} cite={citeData} url={url} title={common.title} anchorRefs />
        {p.citations.length > 0 && <div className={styles.prose}><Citations citations={p.citations} labels={citationLabels(t, p.citations.length)} headingLevel={2} backLinks /></div>}
        <CreativeCredits credits={p.creativeCredits} />
      </div>
    );
    ld = workJsonLd({ title: p.title, description: p.abstract, path: href, date: p.publishedAt, medium: medium.slug });
  }

  const metaLine = [duration ? `Runtime ${formatRuntime(duration)}` : undefined, imageCount ? `${imageCount} images` : undefined].filter(Boolean).join(" / ");

  return (
    <article className={`page ${styles.page}`}>
      <p className="print-only">{siteName} Originals / {url}</p>
      <JsonLd data={ld} />
      <JsonLd data={breadcrumbJsonLd([["Originals", "/originals"], [medium.label, `/originals/${medium.slug}`], [common.title, href]])} />
      <nav className={styles.crumb} aria-label="Breadcrumb">
        <ol>
          <li><Link href="/originals">Originals</Link></li>
          <li><Link href={`/originals/${medium.slug}`}>{medium.label}</Link></li>
          <li><span aria-current="page">{common.title}</span></li>
        </ol>
      </nav>
      <header className={styles.head}>
        <div className={styles.tags}>
          <span className={`${styles.tag} ${styles.tagMedium}`}>{medium.label}</span>
          <span className={`${styles.tag} ${styles.tagStatus}`}>Published</span>
          <time className={styles.mono} dateTime={isoDate(common.date)}>{formatDate(common.date)}</time>
          {metaLine && <span className={styles.mono}>{metaLine}</span>}
        </div>
        <h1>{common.title}</h1>
        {common.standfirst && <p className={styles.stand}>{common.standfirst}</p>}
        <p className={styles.credit}>By <a href={AUTHOR.url} rel="noopener noreferrer">{AUTHOR.name}</a>{collaborators.length > 0 && <> with {collaborators.map((c) => `${c.name} (${c.role})`).join(", ")}</>}</p>
      </header>
      <hr className={styles.rule} />
      {body}
      <footer className={styles.footer}>
        <p className={styles.licence}>{common.licence || DEFAULT_LICENCE}</p>
        {d.kind === "creative" && (
          <div className={styles.actions} role="group" aria-label="Share and cite" data-print="hide">
            <ShareCite url={url} title={common.title} cite={citeData} labels={shareLabels(t)} />
          </div>
        )}
        {related.length > 0 && (
          <section aria-labelledby="more-in" data-print="hide"><h2 id="more-in" className={styles.mono} style={{ marginBottom: "var(--space-3)" }}>More in {medium.label} <span className="visually-hidden">({formatDateLong(common.date)})</span></h2>
            <ul className={styles.more}>{related.map((w, i) => <li key={w.id}><WorkCard work={w} index={i} /></li>)}</ul>
          </section>
        )}
        <nav className={styles.pager} aria-label="Previous and next work" data-print="hide">
          {prev ? <Link className={styles.pagerLink} href={prev.href}><span>← Newer</span>{prev.title}</Link> : <span />}
          {next ? <Link className={styles.pagerLink} href={next.href}><span>Older →</span>{next.title}</Link> : <span />}
        </nav>
      </footer>
    </article>
  );
}
