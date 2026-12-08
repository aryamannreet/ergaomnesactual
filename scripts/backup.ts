// Backup export: Sanity dataset + identity vault. See BACKUP-AND-RESTORE.md.
// Usage: bun run backup            (writes into ./backups, which is git-ignored)
//        BACKUP_DIR=/path bun run backup
import { mkdirSync, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { planBackup } from "../src/lib/backup/plan";

const outDir = process.env.BACKUP_DIR ?? "backups";
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";

mkdirSync(outDir, { recursive: true });
const steps = planBackup({ now: new Date(), dataset, projectId, outDir, hasVaultUrl: Boolean(process.env.BACKUP_DATABASE_URL) });

let failed = 0;
for (const step of steps) {
  const missing = step.secretEnv.filter((n) => !process.env[n]);
  if (missing.length) {
    console.error(`SKIPPED  ${step.label}: missing ${missing.join(", ")}`);
    failed++;
    continue;
  }
  const [cmd, ...args] = step.command;
  const res = spawnSync(cmd, args, { stdio: "inherit", env: process.env });
  if (res.status !== 0 || !existsSync(step.file) || statSync(step.file).size === 0) {
    console.error(`FAILED   ${step.label}`);
    failed++;
  } else {
    console.log(`OK       ${step.label} -> ${step.file} (${statSync(step.file).size} bytes)`);
  }
}
if (!process.env.BACKUP_DATABASE_URL) {
  console.log("NOTE     BACKUP_DATABASE_URL not set: the identity vault was not backed up.");
}
process.exit(failed ? 1 : 0);
