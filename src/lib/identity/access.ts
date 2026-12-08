import { can, type Role } from "../auth/roles";
import { auditStore, type AuditEntry, type AuditStore } from "./audit";
import { decrypt, parseKey } from "./crypto";
import { vaultStore, type VaultStore } from "./vault";

/**
 * The ONLY code path that decrypts an identity. Rules, in order:
 *  1. role check from the matrix (Admin and Editor-in-Chief only);
 *  2. an audit row is written BEFORE anything is decrypted; if the audit write fails, access is refused;
 *  3. denied attempts by a verified user are audited too.
 * Imported only by src/app/api/identity/* (tests/security/identity-boundary.test.ts enforces this).
 */
export type Actor = { id: string; role: Role };
export type Deps = { vault?: VaultStore; audit?: AuditStore; keyB64?: string };
export type ReadResult = { ok: true; name: string; email: string } | { ok: false; reason: "forbidden" | "notFound" | "unavailable" };

const PITCH_ID = /^[a-z2-9]{12}$/;

export async function readIdentity(actor: Actor, pitchId: string, deps: Deps = {}): Promise<ReadResult> {
  try {
    const audit = deps.audit ?? auditStore();
    if (!can(actor.role, "read", "identity")) {
      await audit.append({ actorId: actor.id, role: actor.role, action: "denied", recordId: PITCH_ID.test(pitchId) ? pitchId : "invalid" });
      return { ok: false, reason: "forbidden" };
    }
    if (!PITCH_ID.test(pitchId)) return { ok: false, reason: "notFound" };
    await audit.append({ actorId: actor.id, role: actor.role, action: "read", recordId: pitchId });
    const row = await (deps.vault ?? vaultStore()).getEncrypted(pitchId);
    if (!row) return { ok: false, reason: "notFound" };
    const key = parseKey(deps.keyB64 ?? process.env.VAULT_ENCRYPTION_KEY);
    return { ok: true, name: decrypt(row.nameEnc, key), email: decrypt(row.emailEnc, key) };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

export async function readAuditLog(actor: Actor, limit = 100, deps: Deps = {}): Promise<{ ok: true; entries: AuditEntry[] } | { ok: false; reason: "forbidden" | "unavailable" }> {
  try {
    const audit = deps.audit ?? auditStore();
    if (!can(actor.role, "read", "identity")) {
      await audit.append({ actorId: actor.id, role: actor.role, action: "denied", recordId: "audit-log" });
      return { ok: false, reason: "forbidden" };
    }
    await audit.append({ actorId: actor.id, role: actor.role, action: "list-audit", recordId: "audit-log" });
    return { ok: true, entries: await audit.list(limit) };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
