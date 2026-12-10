import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** An authenticated AES-256-GCM envelope. The caller owns the key and its purpose. */
export function sealEncryptedValue(value: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), ciphertext.toString("base64url"), cipher.getAuthTag().toString("base64url")].join(".");
}

export function openEncryptedValue(value: string, key: Buffer): string {
  const [version, iv, ciphertext, tag, extra] = value.split(".");
  if (version !== "v1" || !iv || !ciphertext || !tag || extra !== undefined) throw new Error("Unsupported encrypted envelope");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}
