/**
 * Minimal Postgres access for Neon over its HTTPS SQL endpoint, using fetch only (no driver package).
 * Every value travels as a bound parameter ($1, $2 ...); SQL text is always a fixed string in this codebase.
 * Server only. When @neondatabase/serverless is approved for install, this file is the one place to swap.
 * VERIFY against a real Neon database before launch (SECURITY.md).
 */
export interface Sql {
  query(text: string, params?: string[]): Promise<string[][]>;
}
type Fetch = typeof fetch;

export function neonHttp(connectionString: string, fetchImpl: Fetch = fetch): Sql {
  const host = new URL(connectionString).hostname;
  return {
    async query(text, params = []) {
      const res = await fetchImpl(`https://${host}/sql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Neon-Connection-String": connectionString,
          "Neon-Raw-Text-Output": "true",
          "Neon-Array-Mode": "true",
        },
        body: JSON.stringify({ query: text, params }),
        cache: "no-store",
      });
      // Never include the response body in an error: it can echo query values.
      if (!res.ok) throw new Error("vault query failed");
      const out = (await res.json()) as { rows?: string[][] };
      return out.rows ?? [];
    },
  };
}

export function sqlFromEnv(env: NodeJS.ProcessEnv = process.env, fetchImpl?: Fetch): Sql | null {
  return env.DATABASE_URL ? neonHttp(env.DATABASE_URL, fetchImpl) : null;
}
