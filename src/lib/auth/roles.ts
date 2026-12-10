/**
 * Roles and permission matrix (PLAN.md section 5, owner decisions 2 and 4).
 * Pure data and functions with no imports, so server routes, the Studio config and tests share one source.
 * Server routes must call `can()` / `canMoveTo()`; hiding Studio buttons is never the enforcement.
 */
export const ROLES = ["admin", "editor-in-chief", "editor", "fact-checker", "contributor"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_TITLES: Record<Role, string> = {
  admin: "Admin",
  "editor-in-chief": "Editor-in-Chief",
  editor: "Editor",
  "fact-checker": "Fact-checker",
  contributor: "Contributor",
};

export const WORKFLOW = ["draft", "in-edit", "fact-check", "ready", "scheduled", "published"] as const;
export type WorkflowStatus = (typeof WORKFLOW)[number];

export const RESOURCES = [
  "article", "paper", "review", "person", "identity", "glossaryTerm", "citation", "notice",
  "pitch", "wantedTopic", "galleryItem", "correctionRequest", "event", "section", "tickerItem",
  "page", "siteText", "settings", "redirect", "users", "creativeWork", "collection", "medium",
] as const;
export type Resource = (typeof RESOURCES)[number];
export type Action = "read" | "create" | "edit" | "publish" | "signoff";

/** true = allowed, "own" = only documents the caller owns, absent = denied. */
type Grant = true | "own";
type Matrix = Partial<Record<Resource, Partial<Record<Action, Grant>>>>;

const ALL: Partial<Record<Action, Grant>> = { read: true, create: true, edit: true, publish: true, signoff: true };
const NO_PUBLISH: Partial<Record<Action, Grant>> = { read: true, create: true, edit: true };
const READ: Partial<Record<Action, Grant>> = { read: true };

const full = (): Matrix => Object.fromEntries(RESOURCES.map((r) => [r, ALL]));

const MATRIX: Record<Role, Matrix> = {
  admin: full(),
  "editor-in-chief": { ...full(), users: {} }, // everything except users and roles
  editor: {
    article: NO_PUBLISH, paper: NO_PUBLISH, review: NO_PUBLISH, person: NO_PUBLISH,
    glossaryTerm: NO_PUBLISH, citation: NO_PUBLISH, notice: NO_PUBLISH,
    pitch: { read: true, edit: true }, wantedTopic: NO_PUBLISH,
    galleryItem: NO_PUBLISH, event: NO_PUBLISH, section: NO_PUBLISH, tickerItem: NO_PUBLISH,
    page: NO_PUBLISH, siteText: { read: true, edit: true }, settings: READ, redirect: READ,
    correctionRequest: { read: true, edit: true },
  },
  "fact-checker": {
    article: { read: true, signoff: true }, paper: { read: true, signoff: true }, review: READ,
    person: READ, glossaryTerm: { read: true, create: true }, citation: { read: true, create: true },
    notice: { read: true, create: true }, pitch: READ, wantedTopic: READ,
    galleryItem: { read: true, signoff: true }, event: READ, section: READ, tickerItem: READ,
    correctionRequest: READ,
  },
  contributor: {
    article: { read: "own", create: true, edit: "own" }, paper: { read: "own", create: true, edit: "own" },
    person: { read: true, edit: "own" }, glossaryTerm: READ, citation: READ, wantedTopic: READ,
  },
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** `ownerId` / `callerId` are only needed for "own" grants; missing ids deny. */
export function can(
  role: Role | null | undefined,
  action: Action,
  resource: Resource,
  ctx: { ownerId?: string | null; callerId?: string | null } = {},
): boolean {
  if (!role || !isRole(role)) return false;
  const grant = MATRIX[role][resource]?.[action];
  if (grant === true) return true;
  if (grant === "own") return !!ctx.ownerId && !!ctx.callerId && ctx.ownerId === ctx.callerId;
  return false;
}

/** Workflow transitions. Only Editor-in-Chief and Admin publish or schedule (decision 4). */
export function canMoveTo(role: Role | null | undefined, from: WorkflowStatus, to: WorkflowStatus): boolean {
  if (!role) return false;
  if (role === "admin" || role === "editor-in-chief") return from !== to;
  const fi = WORKFLOW.indexOf(from);
  const ti = WORKFLOW.indexOf(to);
  if (fi < 0 || ti < 0 || from === to) return false;
  if (role === "editor") return to !== "scheduled" && to !== "published" && from !== "scheduled" && from !== "published";
  if (role === "fact-checker") return from === "fact-check" && to === "ready";
  return false; // contributor
}

/**
 * Map a Sanity Studio user's role names to one of ours. Unknown or missing roles get the
 * least-privileged role. Sanity's built-in "administrator" maps to admin; custom roles named
 * like ours map directly (needs a Sanity plan with custom roles, see PLAN.md A1/A3 VERIFY).
 */
export function resolveRole(sanityRoleNames: readonly string[] | undefined): Role {
  const names = sanityRoleNames ?? [];
  const order: Role[] = ["admin", "editor-in-chief", "editor", "fact-checker", "contributor"];
  for (const r of order) if (names.includes(r)) return r;
  if (names.includes("administrator")) return "admin";
  if (names.includes("editor")) return "editor";
  return "contributor";
}
