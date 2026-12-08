import { encrypt, parseKey } from "./crypto";
import { sqlFromEnv, type Sql } from "./neon-http";
export { vaultAvailable } from "./available";

/**
 * The identity vault: the ONLY place a writer's real name and email are stored (PLAN.md section 6).
 * It is not Sanity, so no CMS query, token, export or webhook can contain it.
 *
 * Boundaries (enforced by tests/security/identity-boundary.test.ts and an ESLint rule):
 *  - this file's public-flow functions are used by the pitch routes and the private status page;
 *  - `vaultStore()` and everything that DECRYPTS lives behind src/lib/identity/access.ts, which checks the
 *    caller's role and writes an audit row before it returns anything.
 */
export type IdentityRecord = { pitchId: string; name: string; email: string; tokenHash: string };
export type EncryptedRow = { pitchId: string; nameEnc: string; emailEnc: string; tokenHash: string };

export interface VaultStore {
  put(row: EncryptedRow): Promise<void>;
  pitchIdByTokenHash(tokenHash: string): Promise<string | null>;
  getEncrypted(pitchId: string): Promise<{ nameEnc: string; emailEnc: string } | null>;
  remove(pitchId: string): Promise<void>;
}

/** Dev and test only: process memory, gone on restart. Refused in production. */
export class MemoryStore implements VaultStore {
  private rows = new Map<string, EncryptedRow>();
  async put(r: EncryptedRow) { this.rows.set(r.pitchId, { ...r }); }
  async pitchIdByTokenHash(h: string) { for (const r of this.rows.values()) if (r.tokenHash === h) return r.pitchId; return null; }
  async getEncrypted(id: string) { const r = this.rows.get(id); return r ? { nameEnc: r.nameEnc, emailEnc: r.emailEnc } : null; }
  async remove(pitchId: string) { this.rows.delete(pitchId); }
}

/** Neon Postgres. Table definition: scripts/vault-schema.sql. */
export class PgStore implements VaultStore {
  constructor(private sql: Sql) {}
  async put(r: EncryptedRow) {
    await this.sql.query("INSERT INTO identity_pitch (pitch_id, name_enc, email_enc, token_hash) VALUES ($1, $2, $3, $4)", [r.pitchId, r.nameEnc, r.emailEnc, r.tokenHash]);
  }
  async pitchIdByTokenHash(h: string) {
    const rows = await this.sql.query("SELECT pitch_id FROM identity_pitch WHERE token_hash = $1 LIMIT 1", [h]);
    return rows[0]?.[0] ?? null;
  }
  async getEncrypted(pitchId: string) {
    const rows = await this.sql.query("SELECT name_enc, email_enc FROM identity_pitch WHERE pitch_id = $1 LIMIT 1", [pitchId]);
    return rows[0] ? { nameEnc: rows[0][0], emailEnc: rows[0][1] } : null;
  }
  async remove(pitchId: string) {
    await this.sql.query("DELETE FROM identity_pitch WHERE pitch_id = $1", [pitchId]);
  }
}

const g = globalThis as unknown as { __vaultMemory?: MemoryStore };

/** @internal Used by access.ts only. */
export function vaultStore(env: NodeJS.ProcessEnv = process.env): VaultStore {
  const sql = sqlFromEnv(env);
  if (sql) return new PgStore(sql);
  if (env.NODE_ENV === "production") throw new Error("Vault database is not configured");
  return (g.__vaultMemory ??= new MemoryStore());
}

export async function storeIdentity(rec: IdentityRecord): Promise<void> {
  const key = parseKey(process.env.VAULT_ENCRYPTION_KEY);
  await vaultStore().put({ pitchId: rec.pitchId, nameEnc: encrypt(rec.name, key), emailEnc: encrypt(rec.email, key), tokenHash: rec.tokenHash });
}
export const pitchIdForToken = (tokenHash: string) => vaultStore().pitchIdByTokenHash(tokenHash);
export const removeIdentity = (pitchId: string) => vaultStore().remove(pitchId);
