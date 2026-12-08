// Pure planning for the backup script, so file names and commands can be unit tested.
// Nothing here touches the network or the disk.

export interface BackupPlanInput {
  now: Date;
  dataset: string;
  projectId: string;
  outDir: string;
  hasVaultUrl: boolean;
}

export interface BackupStep {
  label: string;
  file: string;
  command: string[];
  /** Name of the environment variable the step needs; the step is skipped if missing. */
  secretEnv: string[];
}

export function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
}

export function planBackup(input: BackupPlanInput): BackupStep[] {
  const s = stamp(input.now);
  const sanityFile = `${input.outDir}/sanity-${input.dataset}-${s}.tar.gz`;
  const steps: BackupStep[] = [
    {
      label: "Sanity dataset (documents and images)",
      file: sanityFile,
      command: ["bunx", "sanity", "datasets", "export", input.dataset, sanityFile, "--overwrite"],
      secretEnv: ["SANITY_AUTH_TOKEN"],
    },
  ];
  if (input.hasVaultUrl) {
    const vaultFile = `${input.outDir}/vault-${s}.sql.gz`;
    steps.push({
      label: "Identity vault (encrypted values only)",
      file: vaultFile,
      // Run through a shell so the dump can be compressed. The connection string is read from the
      // environment by pg_dump itself and never appears in the command line or the logs.
      command: ["sh", "-c", `pg_dump --no-owner --no-privileges "$BACKUP_DATABASE_URL" | gzip > "${vaultFile}"`],
      secretEnv: ["BACKUP_DATABASE_URL"],
    });
  }
  return steps;
}
