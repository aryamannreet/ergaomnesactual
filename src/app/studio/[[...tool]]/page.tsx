import { NextStudio } from "next-sanity/studio";
import config from "../../../../sanity.config";
import { sanityConfigured } from "../../../lib/sanity/env";

export const dynamic = "force-static";
export { viewport } from "next-sanity/studio";

export default function StudioPage() {
  if (!sanityConfigured) {
    return (
      <main style={{ font: "16px/1.5 system-ui, sans-serif", padding: 32, maxWidth: 640 }}>
        <h1>Admin not connected yet</h1>
        <p>Set NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET (see .env.example), then reload this page.</p>
      </main>
    );
  }
  return <NextStudio config={config} />;
}
