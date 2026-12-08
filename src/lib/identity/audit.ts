import { sqlFromEnv, type Sql } from "./neon-http";

/**
 * Identity access audit. One row per access: who (opaque Studio user id), their role, what, which record, when.
 * Rows contain NO personal data: no name, email, pitch text or IP. Append-only (see scripts/vault-schema.sql).
 */
export type AuditAction = "read" | "denied" | "list-audit";
export type AuditEntry = { at: string; actorId: string; role: string; action: AuditAction; recordId: string };

export interface AuditStore {
  append(e: Omit<AuditEntry, "at">): Promise<void>;
  list(limit: number): Promise<AuditEntry[]>;
}

export class MemoryAudit implements AuditStore {
  rows: AuditEntry[] = [];
  async append(e: Omit<AuditEntry, "at">) { this.rows.unshift({ ...e, at: new Date().toISOString() }); }
  async list(limit: number) { return this.rows.slice(0, limit); }
}

export class PgAudit implements AuditStore {
  constructor(private sql: Sql) {}
  async append(e: Omit<AuditEntry, "at">) {
    await this.sql.query("INSERT INTO identity_audit (actor_id, role, action, record_id) VALUES ($1, $2, $3, $4)", [e.actorId, e.role, e.action, e.recordId]);
  }
  async list(limit: number) {
    const rows = await this.sql.query("SELECT at, actor_id, role, action, record_id FROM identity_audit ORDER BY id DESC LIMIT $1", [String(Math.min(Math.max(limit, 1), 500))]);
    return rows.map((r) => ({ at: new Date(r[0]).toISOString(), actorId: r[1], role: r[2], action: r[3] as AuditAction, recordId: r[4] }));
  }
}

const g = globalThis as unknown as { __auditMemory?: MemoryAudit };

export function auditStore(env: NodeJS.ProcessEnv = process.env): AuditStore {
  const sql = sqlFromEnv(env);
  if (sql) return new PgAudit(sql);
  if (env.NODE_ENV === "production") throw new Error("Audit database is not configured");
  return (g.__auditMemory ??= new MemoryAudit());
}
