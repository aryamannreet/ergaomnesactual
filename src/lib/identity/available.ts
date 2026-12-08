/** Whether the vault can accept pitches in this environment. Reads configuration only; touches no identity data. */
export function vaultAvailable(env: NodeJS.ProcessEnv = process.env): boolean {
  if (!env.VAULT_ENCRYPTION_KEY) return false;
  if (env.NODE_ENV === "production") return Boolean(env.DATABASE_URL);
  return true;
}
