import type { SchemaTypeDefinition } from "sanity";
import { settings, settingsObjects } from "./settings";
import { siteText } from "./siteText";
import { tickerItem } from "./tickerItem";
import { sharedObjects } from "./objects";
import { article } from "./article";
import { paper, paperObjects } from "./paper";
import { review } from "./review";
import { person } from "./person";
import { section, glossaryTerm, citation, notice, event, redirect } from "./editorial";
import { pitch, wantedTopic, galleryItem, correctionRequest } from "./community";
import { page, pageBlocks } from "./page";
import { collection, creativeCredit, creativeWork, medium } from "./works";

/** Identity is intentionally absent: real names and contact details live in the vault, not in Sanity (PLAN.md A1). */
export const schemaTypes: SchemaTypeDefinition[] = [
  settings, siteText, tickerItem, ...settingsObjects,
  ...sharedObjects,
  article, paper, ...paperObjects, review, person, section, glossaryTerm, citation, notice, event, redirect,
  pitch, wantedTopic, galleryItem, correctionRequest,
  page, ...pageBlocks,
  collection, creativeCredit, creativeWork, medium,
];

/** Document types that exist once, with a fixed id. */
export const SINGLETON_TYPES = ["settings"] as const;
