import { createClient } from "next-sanity";
import { sanityEnv, sanityConfigured } from "./env";

/**
 * Server-only client with a write token, used by the form routes to create pitch records
 * and claim wanted topics. The token needs Editor permission on the dataset and must live
 * only in SANITY_WRITE_TOKEN (never NEXT_PUBLIC_*). Never import this from a client component.
 */
export const writeConfigured = () => sanityConfigured && Boolean(process.env.SANITY_WRITE_TOKEN);

let client: ReturnType<typeof createClient> | null = null;
export function writeClient() {
  if (!writeConfigured()) throw new Error("Sanity write access is not configured");
  return (client ??= createClient({ ...sanityEnv, token: process.env.SANITY_WRITE_TOKEN, useCdn: false, perspective: "raw" }));
}
