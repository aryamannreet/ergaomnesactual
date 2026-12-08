import type { StructureResolver } from "sanity/structure";
import { can, resolveRole, type Resource } from "../src/lib/auth/roles";

const SINGLETON_ID = "settings";

/** [resource, title]. Order is the order in the Studio sidebar. */
const LISTS: [Resource, string][] = [
  ["article", "Articles"], ["paper", "Papers"], ["review", "Paper reviews"], ["notice", "Notices and corrections"],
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
  for (const [resource, title] of LISTS) {
    if (visible(resource)) items.push(S.documentTypeListItem(resource).title(title));
  }
  return S.list().title("Erga Omnes").items(items);
};
