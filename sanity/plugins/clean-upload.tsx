import { useState } from "react";
import { useClient } from "sanity";
import type { AssetSource, AssetSourceComponentProps } from "sanity";

/**
 * The ONLY upload route in the Studio (direct upload by drag-and-drop or paste is switched off in sanity.config.ts).
 * The picked image goes to /api/upload/sanitize, which re-encodes it from pixels (no EXIF, GPS, XMP, IPTC) and
 * refuses a file whose metadata names someone other than the credit name given here. The clean copy, under a random
 * file name, is then uploaded to Sanity with the signed-in user's own session. PDFs are refused until PDF cleaning is installed.
 */
const MESSAGES: Record<string, string> = {
  tooLarge: "That file is too large. Export it for the web at 4 MB or less and try again.",
  unsupportedType: "Only JPEG, PNG and WebP images are accepted.",
  unreadable: "That image could not be read. Export it again and retry.",
  pdfUnsupported: "PDF upload is switched off until PDF metadata cleaning is installed. See SECURITY.md.",
  rateLimited: "Too many uploads for now. Please wait a while.",
  unavailable: "The upload cleaner is not available right now.",
  rejected: "The upload cleaner refused this request.",
};

function CleanUpload({ action, assetType, accept, onClose, onSelect }: AssetSourceComponentProps) {
  const client = useClient({ apiVersion: "2026-01-01" });
  const [credit, setCredit] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const box: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", display: "grid", placeItems: "center", zIndex: 1000000 };
  const card: React.CSSProperties = { background: "#fff", color: "#111", padding: 24, maxWidth: 520, width: "calc(100% - 32px)", font: "14px/1.5 system-ui, sans-serif", border: "3px solid #111" };

  async function handle(file: File) {
    setBusy(true); setMessage(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("creditName", credit.trim());
      const res = await fetch("/api/upload/sanitize", { method: "POST", body, credentials: "same-origin" });
      if (!res.ok) {
        const info = (await res.json().catch(() => ({}))) as { code?: string; names?: string[] };
        if (info.code === "nameMismatch") setMessage(`This file's hidden properties name ${(info.names ?? []).map((n) => `"${n}"`).join(", ")}, which does not match the credit name above. Nothing was uploaded. Remove the properties yourself or fix the credit name.`);
        else setMessage(MESSAGES[info.code ?? "unavailable"] ?? MESSAGES.unavailable);
        return;
      }
      const clean = await res.blob();
      const filename = res.headers.get("X-Eo-Filename") ?? "upload";
      const asset = await client.assets.upload(assetType === "file" ? "file" : "image", clean, { filename, contentType: clean.type });
      onSelect([{ kind: "assetDocumentId", value: asset._id }]);
      onClose();
    } catch {
      setMessage(MESSAGES.unavailable);
    } finally {
      setBusy(false);
    }
  }

  if (action !== "upload") {
    return (
      <div style={box} role="dialog" aria-modal="true"><div style={card}>
        <p>Choosing an existing file is switched off. Upload the image again; an identical file reuses the same asset.</p>
        <button type="button" onClick={onClose}>Close</button>
      </div></div>
    );
  }
  return (
    <div style={box} role="dialog" aria-modal="true" aria-label="Upload a clean copy"><div style={card}>
      <h2 style={{ margin: "0 0 8px" }}>Upload a clean copy</h2>
      <p style={{ margin: "0 0 12px" }}>Metadata (location, camera, names) is removed and the file gets a random name. Photos must be 4 MB or less.</p>
      <label style={{ display: "block", marginBottom: 12 }}>
        Credit name for this file (leave empty if it is anonymous)
        <input style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }} value={credit} onChange={(e) => setCredit(e.target.value)} maxLength={200} autoComplete="off" />
      </label>
      <input type="file" accept={accept || "image/jpeg,image/png,image/webp"} disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void handle(f); }} />
      {busy && <p role="status">Cleaning and uploading...</p>}
      {message && <p role="alert" style={{ color: "#b00020" }}>{message}</p>}
      <p style={{ marginTop: 16 }}><button type="button" onClick={onClose} disabled={busy}>Cancel</button></p>
    </div></div>
  );
}

export const cleanUploadSource: AssetSource = { name: "erga-omnes-clean", title: "Clean upload", component: CleanUpload, uploadMode: "component" };
