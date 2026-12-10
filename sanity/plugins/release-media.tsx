"use client";

import { useState } from "react";
import { type AssetSource, type AssetSourceComponentProps, useClient, useCurrentUser } from "sanity";
import { resolveRole } from "../../src/lib/auth/roles";
import { sanityEnv } from "../../src/lib/sanity/env";

const EXTENSIONS: Record<string, string> = {
  "video/mp4": "mp4", "video/webm": "webm",
  "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/wav": "wav", "audio/webm": "webm",
  "text/vtt": "vtt",
};

function ReleaseMedia({ accept, onClose, onSelect }: AssetSourceComponentProps) {
  const client = useClient({ apiVersion: sanityEnv.apiVersion });
  const role = resolveRole(useCurrentUser()?.roles.map((item) => item.name));
  const allowed = role === "admin" || role === "editor-in-chief";
  const [attested, setAttested] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    if (!allowed || !attested) return;
    const extension = EXTENSIONS[file.type] || (file.name.toLowerCase().endsWith(".vtt") ? "vtt" : "");
    const mime = extension === "vtt" ? "text/vtt" : file.type;
    if (!extension || !accept?.split(",").some((item) => item.trim() === mime)) {
      setError("Choose a supported file for this field.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const asset = await client.assets.upload("file", file, { filename: `${crypto.randomUUID()}.${extension}`, contentType: mime, preserveFilename: false });
      onSelect([{ kind: "assetDocumentId", value: asset._id }]);
      onClose();
    } catch {
      setError("Upload failed. Check the file and your Sanity permissions.");
    } finally {
      setUploading(false);
    }
  }

  return <dialog open aria-label="Upload release-ready media">
    <h2>Upload release-ready media</h2>
    {allowed ? <>
      <p>Sanity serves uploaded files from its asset CDN. Export a public copy and review its metadata, images, sound and captions before upload.</p>
      <label><input type="checkbox" checked={attested} disabled={uploading} onChange={(event) => setAttested(event.target.checked)} /> This file is cleared for public release.</label>
      <input aria-label="Choose a media file" type="file" accept={accept} disabled={!attested || uploading} onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void upload(file);
      }} />
    </> : <p>This upload requires a Publications editor-in-chief or administrator.</p>}
    {uploading && <p role="status">Uploading…</p>}
    {error && <p role="alert">{error}</p>}
    <button type="button" onClick={onClose} disabled={uploading}>Close</button>
  </dialog>;
}

export const releaseMedia: AssetSource = { name: "erga-release-media", title: "Release-ready media", component: ReleaseMedia, uploadMode: "component" };
