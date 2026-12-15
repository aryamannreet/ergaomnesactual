import type { ReactNode } from "react";
import Link from "next/link";
import { headingsOf } from "../../lib/content/logic";
import type { Analysis } from "../../lib/content/logic";
import { imageRaw, type PortableBody as Body, type PtBlock, type PtNode } from "../../lib/content/types";
import { isExternal, safeHref } from "../../lib/safe/href";
import { PullQuote } from "../PullQuote/PullQuote";
import { Figure } from "../ImageTreatment/TreatedImage";
import { MarginFlow } from "../Marginalia/MarginFlow";
import { GlossNote, SourceTab, marginStyles, type MarginLabels } from "../Marginalia/Marginalia";
import styles from "./PortableBody.module.css";

/** How many of a piece's first citations get a source tab in the margin. */
export const SOURCE_TABS = 3;

export type BodyLabels = MarginLabels;

type Group = { kind: "node"; node: PtNode } | { kind: "list"; ordered: boolean; items: PtBlock[] };

function group(body: Body): Group[] {
  const out: Group[] = [];
  for (const node of body) {
    if (node._type === "block" && node.listItem) {
      const ordered = node.listItem === "number";
      const last = out.at(-1);
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(node);
      else out.push({ kind: "list", ordered, items: [node] });
    } else out.push({ kind: "node", node });
  }
  return out;
}

function Spans({ block, analysis, refSeen }: { block: PtBlock; analysis?: Analysis; refSeen?: Set<number> }) {
  return (
    <>
      {block.children.map((span, i) => {
        let node: ReactNode = span.text;
        const after: ReactNode[] = [];
        for (const m of span.marks) {
          if (m === "strong") { node = <strong>{node}</strong>; continue; }
          if (m === "em") { node = <em>{node}</em>; continue; }
          const def = block.markDefs.find((d) => d._key === m);
          if (!def) continue;
          if (def._type === "link") {
            const href = safeHref(def.href);
            node = href === "#" ? node : isExternal(href) ? <a href={href} rel="noopener noreferrer">{node}</a> : <Link href={href}>{node}</Link>;
          } else if (def._type === "glossedTerm" && analysis && def.ref) {
            const letter = analysis.termLetter.get(def.ref);
            if (letter) {
              node = (
                <a className={marginStyles.term} href={`#gloss-${def.ref}`} data-linkkey={`g:${def.ref}`}>
                  {node}<sup>{letter}</sup>
                </a>
              );
            }
          } else if (def._type === "citationRef" && analysis && def.ref) {
            const n = analysis.citationNumber.get(def.ref);
            if (n) {
              const first = refSeen && !refSeen.has(n);
              if (first) refSeen.add(n);
              after.push(<sup key={`c${m}`} id={first ? `ref-${n}` : undefined}><a className={marginStyles.ref} href={`#cite-${n}`} data-linkkey={`c:${def.ref}`}>[{n}]</a></sup>);
            }
          }
        }
        return <span key={span._key ?? i}>{node}{after}</span>;
      })}
    </>
  );
}

/**
 * Renders a Portable Text body from a fixed set of node types. There is no raw HTML path:
 * text is always a React child, links pass safeHref, and unknown nodes were dropped when parsed.
 * With `analysis` (articles and papers) glossed terms and citation numbers become links and the margin
 * is filled beside the paragraph that first uses each; without it (page builder) they render as plain text.
 */
export function PortableBody({ body, analysis, labels, anchorRefs = false }: { body: Body; analysis?: Analysis; labels?: BodyLabels; anchorRefs?: boolean }) {
  const refSeen = anchorRefs ? new Set<number>() : undefined;
  const headings = headingsOf(body);
  let h = 0;
  const seenTerms = new Set<string>();
  const seenCites = new Set<string>();

  const content = (g: Group): ReactNode => {
    if (g.kind === "list") {
      const Tag = g.ordered ? "ol" : "ul";
      return <Tag>{g.items.map((b, i) => <li key={b._key ?? i}><Spans block={b} analysis={analysis} refSeen={refSeen} /></li>)}</Tag>;
    }
    const n = g.node;
    switch (n._type) {
      case "block": {
        if (n.style === "h2" || n.style === "h3") {
          const id = headings[h++]?.id;
          const H = n.style;
          return <H id={id} className={styles.heading}><Spans block={n} analysis={analysis} refSeen={refSeen} /></H>;
        }
        if (n.style === "blockquote") return <blockquote className={styles.quote}><Spans block={n} analysis={analysis} refSeen={refSeen} /></blockquote>;
        return <p><Spans block={n} analysis={analysis} refSeen={refSeen} /></p>;
      }
      case "pullQuote":
        return <PullQuote quote={n.quote} highlight={n.highlight} attribution={n.attribution} />;
      case "bodyTable": {
        const [head, ...rows] = n.rows;
        return (
          <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={n.caption ?? undefined}>
            <table className={styles.table}>
              {n.caption && <caption>{n.caption}</caption>}
              {head && <thead><tr>{head.cells.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>}
              <tbody>{rows.map((r, i) => <tr key={i}>{r.cells.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        );
      }
      case "treatedImage": {
        const img = imageRaw.safeParse({ url: n.url, w: n.w, h: n.h, alt: n.alt, credit: n.credit, treatment: n.treatment });
        return img.success ? <Figure image={img.data} sizes="(min-width: 1000px) 640px, 100vw" /> : null;
      }
    }
  };

  const notesFor = (g: Group): ReactNode[] => {
    if (!analysis || !labels) return [];
    const blocks = g.kind === "list" ? g.items : g.node._type === "block" ? [g.node] : [];
    const notes: ReactNode[] = [];
    const tabs: ReactNode[] = [];
    for (const b of blocks) {
      for (const d of b.markDefs) {
        if (!d.ref) continue;
        if (d._type === "glossedTerm" && !seenTerms.has(d.ref)) {
          seenTerms.add(d.ref);
          const term = analysis.terms.get(d.ref);
          const letter = analysis.termLetter.get(d.ref);
          if (term && letter) notes.push(<GlossNote key={`g${d.ref}`} term={term} letter={letter} labels={labels} />);
        }
        if (d._type === "citationRef" && !seenCites.has(d.ref)) {
          seenCites.add(d.ref);
          const num = analysis.citationNumber.get(d.ref);
          const c = analysis.orderedCitations.find((x) => x._id === d.ref);
          if (num && num <= SOURCE_TABS && c) tabs.push(<SourceTab key={`c${d.ref}`} citation={c} n={num} />);
        }
      }
    }
    return [...notes, ...tabs];
  };

  const groups = group(body);
  if (!analysis) return <div className={styles.plain}>{groups.map((g, i) => <div key={i}>{content(g)}</div>)}</div>;

  return (
    <MarginFlow className={styles.article}>
      {groups.map((g, i) => {
        const inner = content(g);
        const notes = notesFor(g);
        return (
          <div key={i} className={styles.row} data-row="">
            <div className={styles.text}>{inner}</div>
            {notes.length > 0 && <div className={styles.margin} data-margin="">{notes}</div>}
          </div>
        );
      })}
    </MarginFlow>
  );
}
