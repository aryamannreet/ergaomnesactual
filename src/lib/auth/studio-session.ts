import { z } from "zod";
import { resolveRole, type Role } from "./roles";
import { sanityEnv } from "../sanity/env";

/**
 * Server-side proof of who is calling. The Studio sends the signed-in user's own Sanity token as a Bearer
 * token; we ask Sanity (not the client) who that is and which roles they hold. Nothing the client claims
 * about itself is trusted, and nothing from the response is stored except the opaque user id in the audit row.
 * Unknown roles resolve to the least-privileged role (roles.ts). Used by the staff-only API routes.
 */
export type StudioUser = { id: string; role: Role };
type Fetch = typeof fetch;

const userSchema = z.object({ id: z.string().min(1).max(128), roles: z.array(z.object({ name: z.string() })).default([]) });
const TOKEN = /^[A-Za-z0-9._~+/=-]{16,2048}$/;

export function bearerToken(headers: Headers): string | null {
  const m = /^Bearer (.+)$/.exec(headers.get("authorization") ?? "");
  return m && TOKEN.test(m[1]) ? m[1] : null;
}

export async function verifyStudioUser(headers: Headers, opts: { fetchImpl?: Fetch; projectId?: string; apiVersion?: string } = {}): Promise<StudioUser | null> {
  const token = bearerToken(headers);
  const projectId = opts.projectId ?? sanityEnv.projectId;
  if (!token || !projectId) return null;
  try {
    const res = await (opts.fetchImpl ?? fetch)(`https://${projectId}.api.sanity.io/v${opts.apiVersion ?? sanityEnv.apiVersion}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const u = userSchema.safeParse(await res.json());
    return u.success ? { id: u.data.id, role: resolveRole(u.data.roles.map((r) => r.name)) } : null;
  } catch {
    return null;
  }
}
