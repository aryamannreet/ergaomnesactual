import type { DocumentActionsResolver, NewDocumentOptionsResolver } from "sanity";
import { RESOURCES, can, resolveRole, type Resource } from "../src/lib/auth/roles";
import { SINGLETON_TYPES } from "./schemaTypes";
import { PreviewAction } from "./plugins/preview-action";

/** Pitch and correction records must stay unpublished drafts so the public, token-less API never returns them. */
const NEVER_PUBLISH = ["pitch", "correctionRequest"];

const isResource = (t: string): t is Resource => (RESOURCES as readonly string[]).includes(t);

/** Remove actions the role may not use. Convenience layer; see src/lib/auth/roles.ts for the real rules. */
export const documentActions: DocumentActionsResolver = (prev, ctx) => {
  const role = resolveRole(ctx.currentUser?.roles.map((r) => r.name));
  const type = ctx.schemaType;
  if (!isResource(type)) return prev;
  const singleton = (SINGLETON_TYPES as readonly string[]).includes(type);
  const actions = prev.filter(({ action }) => {
    if (!action) return true;
    if (singleton && ["unpublish", "delete", "duplicate"].includes(action)) return false;
    if (action === "publish" && NEVER_PUBLISH.includes(type)) return false;
    if (action === "publish") return can(role, "publish", type);
    if (action === "delete" || action === "unpublish") return can(role, "publish", type);
    if (action === "duplicate") return can(role, "create", type);
    return true;
  });
  return (role === "admin" || role === "editor-in-chief") && ["article", "paper", "creativeWork", "collection", "settings"].includes(type)
    ? [...actions, PreviewAction] : actions;
};

export const newDocumentOptions: NewDocumentOptionsResolver = (prev, ctx) => {
  const role = resolveRole(ctx.currentUser?.roles.map((r) => r.name));
  return prev.filter((opt) => {
    if ((SINGLETON_TYPES as readonly string[]).includes(opt.templateId)) return false;
    return !isResource(opt.templateId) || can(role, "create", opt.templateId);
  });
};
