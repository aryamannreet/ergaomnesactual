-- Identity vault (Neon Postgres). Run once, as the database owner. Values are encrypted by the application (AES-256-GCM) before insert.
CREATE TABLE IF NOT EXISTS identity_pitch (
  pitch_id        text PRIMARY KEY,
  name_enc        text NOT NULL,
  email_enc       text NOT NULL,
  token_hash      text NOT NULL UNIQUE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  retention_until timestamptz            -- Retention period is pending institutional approval
);

-- Who opened an identity record. No personal data in this table: opaque Studio user id, role, action, record id.
CREATE TABLE IF NOT EXISTS identity_audit (
  id        bigserial PRIMARY KEY,
  at        timestamptz NOT NULL DEFAULT now(),
  actor_id  text NOT NULL,
  role      text NOT NULL,
  action    text NOT NULL CHECK (action IN ('read', 'denied', 'list-audit')),
  record_id text NOT NULL
);

-- Append-only: refuse UPDATE and DELETE so the trail cannot be quietly edited through the application role.
-- (The database owner can still change it. Keep the owner credentials out of the application.)
CREATE OR REPLACE FUNCTION identity_audit_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'identity_audit is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS identity_audit_no_change ON identity_audit;
CREATE TRIGGER identity_audit_no_change BEFORE UPDATE OR DELETE ON identity_audit
  FOR EACH ROW EXECUTE FUNCTION identity_audit_append_only();
