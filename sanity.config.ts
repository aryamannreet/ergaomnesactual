"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./sanity/schemaTypes";
import { structure } from "./sanity/structure";
import { documentActions, newDocumentOptions } from "./sanity/actions";
import { resolveRole } from "./src/lib/auth/roles";
import { sanityEnv } from "./src/lib/sanity/env";
import { cleanUploadSource } from "./sanity/plugins/clean-upload";
import { identityTool } from "./sanity/plugins/identity-tool";
import { can } from "./src/lib/auth/roles";

export default defineConfig({
  name: "erga-omnes",
  title: "Erga Omnes admin",
  basePath: "/studio",
  projectId: sanityEnv.projectId || "unconfigured",
  dataset: sanityEnv.dataset,
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: sanityEnv.apiVersion })],
  schema: { types: schemaTypes },
  document: { actions: documentActions, newDocumentOptions },
  // Token login keeps the user's token available to our staff-only API calls (identity vault). Cookie login would hide it.
  auth: { loginMethod: "token" },
  // Every image goes through the clean-upload source (metadata stripped, random name). Direct drag/paste upload is off.
  form: {
    image: { assetSources: [cleanUploadSource], directUploads: false },
    file: { assetSources: [cleanUploadSource], directUploads: false },
  },
  tools: (prev, { currentUser }) => {
    const role = resolveRole(currentUser?.roles.map((r) => r.name));
    // Raw query console is for Admin only; the identity vault tool for roles that may read identities.
    const base = role === "admin" ? prev : prev.filter((t) => t.name !== "vision");
    return can(role, "read", "identity") ? [...base, identityTool] : base;
  },
});
