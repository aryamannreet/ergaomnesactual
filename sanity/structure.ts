import type { StructureResolver } from "sanity/structure";
import { can, resolveRole, type Resource } from "../src/lib/auth/roles";
import { EFFECTIVE_BRANCH, FOUNDER_AUTHOR_ID } from "../src/lib/content/branch";
import { sanityEnv } from "../src/lib/sanity/env";

const SINGLETON_ID = "settings";

/** [resource, title]. Order is the order in the Studio sidebar. */
const LISTS: [Resource, string][] = [
  ["article", "Articles"], ["paper", "Papers"], ["review", "Paper reviews"], ["notice", "Notices and corrections"],
  ["creativeWork", "Creative works"], ["collection", "Collections"], ["medium", "Mediums"],
  ["person", "People (public profiles)"], ["section", "Sections"], ["glossaryTerm", "Glossary"], ["citation", "Citations"],
  ["page", "Pages"], ["galleryItem", "Gallery"], ["event", "Events"],
  ["pitch", "Pitches"], ["wantedTopic", "Wanted topics"], ["correctionRequest", "Correction requests"],
  ["tickerItem", "Ticker items"], ["siteText", "Site text"], ["redirect", "Redirects"],
];

/**
 * Desk structure. Hiding entries is a convenience only; real enforcement happens
 * in Sanity's API permissions and in our server routes (see src/lib/auth/roles.ts).
 */
export const structure: StructureResolver = (S, context) => {
  const role = resolveRole(context.currentUser?.roles.map((r) => r.name));
  const visible = (resource: Resource) => can(role, "read", resource) || can(role, "create", resource);
  const items = [];

  if (visible("settings")) {
    items.push(S.listItem().title("Settings").id("settings").child(S.document().schemaType("settings").documentId(SINGLETON_ID).title("Settings")));
    items.push(S.divider());
  }
  const contentTypes = (["article", "paper", "creativeWork"] as const).filter(visible);
  if (contentTypes.length) {
    const views = [
      { id: "all", title: "All content", filter: "true" },
      { id: "originals", title: "Originals", filter: `(${EFFECTIVE_BRANCH}) == "originals"` },
      { id: "publications", title: "Publications", filter: `(${EFFECTIVE_BRANCH}) == "publications"` },
      { id: "drafts", title: "Drafts", filter: '_id in path("drafts.**") || status == "draft"' },
      { id: "scheduled", title: "Scheduled", filter: 'status == "scheduled"' },
      { id: "published", title: "Published", filter: 'status == "published" && !(_id in path("drafts.**"))' },
    ].filter((view) => view.id !== "originals" || role === "admin" || role === "editor-in-chief");
    items.push(S.listItem().id("publishing-views").title("Publishing views").child(S.list().title("Publishing views").items(
      views.map(({ id, title, filter }) => S.listItem().id(id).title(title).child(S.documentList().title(title)
        .apiVersion(sanityEnv.apiVersion).filter(`_type in $types && (${filter})`)
        .params({ types: contentTypes, ...(filter.includes("$founder") ? { founder: FOUNDER_AUTHOR_ID } : {}) })
        .initialValueTemplates([]))),
    )));
  }
  for (const [resource, title] of LISTS) {
    if (visible(resource)) items.push(S.documentTypeListItem(resource).title(title));
  }
  return S.list().title("Erga Omnes").items(items);
};
