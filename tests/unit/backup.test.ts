import { describe, expect, it } from "vitest";
import { planBackup, stamp } from "../../src/lib/backup/plan";

const base = { now: new Date("2026-12-08T03:04:05.678Z"), dataset: "production", projectId: "abc", outDir: "backups" };

describe("backup plan", () => {
  it("stamps file names without colons", () => {
    expect(stamp(base.now)).toBe("20261208T030405Z");
  });
  it("always exports the Sanity dataset", () => {
    const steps = planBackup({ ...base, hasVaultUrl: false });
    expect(steps).toHaveLength(1);
    expect(steps[0].file).toBe("backups/sanity-production-20261208T030405Z.tar.gz");
    expect(steps[0].command.slice(0, 4)).toEqual(["bunx", "sanity", "datasets", "export"]);
  });
  it("adds the vault dump only when a vault URL exists, and never puts the URL on the command line", () => {
    const steps = planBackup({ ...base, hasVaultUrl: true });
    expect(steps).toHaveLength(2);
    expect(steps[1].command.join(" ")).toContain("$BACKUP_DATABASE_URL");
    expect(steps[1].command.join(" ")).not.toMatch(/postgres(ql)?:\/\//);
  });
});
