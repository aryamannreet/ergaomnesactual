import { createClient } from "next-sanity";
import { FOUNDER_AUTHOR_ID, PRINCIPAL_AUTHOR, resolveBranch } from "../src/lib/content/branch";
import { sanityEnv } from "../src/lib/sanity/env";
import { readFile } from "node:fs/promises";

type RecordToClassify = {
  _id: string; _rev: string; _type: string; principal: string | null;
  branch?: string; branchOverride?: string; branchMigrated?: boolean;
};

const apply = process.argv.includes("--apply");
const fixtureOption = process.argv.indexOf("--fixture");
const fixture = fixtureOption === -1 ? undefined : process.argv[fixtureOption + 1];
if (fixtureOption !== -1 && (!fixture || apply)) throw new Error("--fixture requires an NDJSON export path and is dry-run only.");
const token = apply ? process.env.SANITY_WRITE_TOKEN : (process.env.SANITY_READ_TOKEN || process.env.SANITY_WRITE_TOKEN);
if (!FOUNDER_AUTHOR_ID || (!fixture && (!sanityEnv.projectId || !token))) {
  console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, NEXT_PUBLIC_FOUNDER_AUTHOR_ID and a Sanity token. Use a read token for dry runs.");
  process.exit(1);
}

const client = fixture ? undefined : createClient({ ...sanityEnv, token, useCdn: false, perspective: "raw" });
type FixtureRecord = RecordToClassify & { principalAuthor?: { _ref: string }; bylines?: { person?: { _ref: string } }[] };
const rows: FixtureRecord[] = fixture ? (await readFile(fixture, "utf8")).split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)) : [];
const founder = client
  ? await client.fetch<string | null>(`*[_id == $id && _type == "person"][0]._id`, { id: FOUNDER_AUTHOR_ID })
  : rows.find((row) => row._id === FOUNDER_AUTHOR_ID && row._type === "person")?._id;
if (!founder) throw new Error("The configured founder author ID does not identify a published person document in this dataset.");

const docs = client ? await client.fetch<RecordToClassify[]>(`*[_type in ["article", "paper", "creativeWork"] && !(_id in path("versions.**"))] | order(_id asc){
  _id, _rev, _type, branch, branchOverride, branchMigrated, "principal": ${PRINCIPAL_AUTHOR}
}`) : rows.filter((row) => ["article", "paper", "creativeWork"].includes(row._type) && !row._id.startsWith("versions."))
  .map((row) => ({ ...row, principal: row.principalAuthor?._ref ?? row.bylines?.[0]?.person?._ref ?? null }));

const changes = docs.filter((doc) => !doc.branchMigrated).map((doc) => {
  const legacyOverride = doc.branch === "originals" || doc.branch === "publications" ? doc.branch : undefined;
  const override = doc.branchOverride ?? legacyOverride;
  return {
    id: doc._id, revision: doc._rev, type: doc._type,
    mode: override ? "manual" : "automatic",
    branch: resolveBranch(override, doc.principal, founder),
    fields: { branchMigrated: true, ...(!doc.branchOverride && legacyOverride ? { branchOverride: legacyOverride } : {}) },
  };
});

console.log(JSON.stringify({
  ...(fixture ? { source: fixture } : { project: sanityEnv.projectId, dataset: sanityEnv.dataset }), apply, inspected: docs.length,
  changes: changes.map(({ id, type, mode, branch }) => ({ id, type, mode, branch })),
}, null, 2));

if (apply && client) {
  for (const change of changes) {
    await client.patch(change.id).ifRevisionId(change.revision).set(change.fields).commit();
  }
}
