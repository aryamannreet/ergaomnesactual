import { useEffect, useState } from "react";
import { useSource } from "sanity";

/**
 * Studio tool for Admin and Editor-in-Chief: reveal a pitch's real name and email, and read the access log.
 * The browser never gets the data from Sanity. It calls our server with the signed-in user's own token; the server
 * verifies the user and role with Sanity, writes an audit row first, and only then decrypts (src/lib/identity/access.ts).
 */
type Entry = { at: string; actorId: string; role: string; action: string; recordId: string };

function useToken(): string | null {
  const { auth } = useSource();
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const sub = auth.token?.subscribe((t) => setToken(t));
    return () => sub?.unsubscribe();
  }, [auth]);
  return token;
}

async function call(path: string, token: string, body?: unknown) {
  const res = await fetch(path, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}), cache: "no-store" });
  return { status: res.status, data: (await res.json().catch(() => ({}))) as Record<string, unknown> };
}

function IdentityTool() {
  const token = useToken();
  const [pitchId, setPitchId] = useState("");
  const [shown, setShown] = useState<{ name: string; email: string } | null>(null);
  const [log, setLog] = useState<Entry[] | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function reveal() {
    setNote(null); setShown(null);
    if (!token) return setNote("No session token. Sign out and in again.");
    const r = await call("/api/identity/read", token, { pitchId: pitchId.trim() });
    if (r.status === 200 && r.data.ok) setShown({ name: String(r.data.name), email: String(r.data.email) });
    else setNote(r.status === 403 || r.status === 401 ? "You do not have access to identities." : r.status === 404 ? "No identity for that pitch id." : "Not available right now.");
  }
  async function showLog() {
    setNote(null);
    if (!token) return setNote("No session token. Sign out and in again.");
    const r = await call("/api/identity/audit", token);
    if (r.status === 200 && Array.isArray(r.data.entries)) setLog(r.data.entries as Entry[]);
    else setNote("Not available right now.");
  }

  return (
    <div style={{ padding: 24, font: "14px/1.5 system-ui, sans-serif", maxWidth: 720 }}>
      <h1 style={{ marginTop: 0 }}>Identity vault</h1>
      <p>Opening an identity is recorded: your user id, role, the pitch id and the time. Open one only when you need to.</p>
      <label>Pitch id (12 characters, shown on the pitch)
        <input value={pitchId} onChange={(e) => setPitchId(e.target.value)} maxLength={12} autoComplete="off" style={{ display: "block", padding: 8, margin: "4px 0 8px" }} />
      </label>
      <button type="button" onClick={() => void reveal()} disabled={pitchId.trim().length !== 12}>Open identity (logged)</button>{" "}
      <button type="button" onClick={() => void showLog()}>Show access log</button>
      {note && <p role="alert">{note}</p>}
      {shown && <dl><dt>Name</dt><dd>{shown.name}</dd><dt>Email</dt><dd>{shown.email}</dd></dl>}
      {log && (
        <table style={{ borderCollapse: "collapse", marginTop: 16 }}>
          <thead><tr><th align="left">When</th><th align="left">User id</th><th align="left">Role</th><th align="left">Action</th><th align="left">Record</th></tr></thead>
          <tbody>{log.map((e, i) => <tr key={i}><td>{e.at}</td><td>{e.actorId}</td><td>{e.role}</td><td>{e.action}</td><td>{e.recordId}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

export const identityTool = { name: "identity", title: "Identity vault", component: IdentityTool };
