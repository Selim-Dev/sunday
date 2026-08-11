import "server-only";
import { put, del } from "@vercel/blob";
import { env } from "@/config/env";

const EXT_TO_TYPE: Record<string, string> = {
  pdf: "pdf",
  doc: "doc",
  docx: "docx",
  xls: "xls",
  xlsx: "xlsx",
  png: "png",
  jpg: "jpg",
  jpeg: "jpg",
  ppt: "ppt",
  pptx: "pptx",
};

export function fileTypeFromName(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_TYPE[ext] ?? null;
}

export function validateUpload(
  name: string,
  size: number,
): { ok: true; fileType: string } | { ok: false; error: string } {
  const fileType = fileTypeFromName(name);
  if (!fileType) return { ok: false, error: "Unsupported file type" };
  if (size <= 0) return { ok: false, error: "Empty file" };
  if (size > env.UPLOAD_MAX_BYTES) return { ok: false, error: "File exceeds size limit" };
  return { ok: true, fileType };
}

/**
 * Persist an upload to Vercel Blob and return its (unguessable) public URL as the
 * storage key. The URL is stored on the Attachment doc and never exposed to the
 * client directly — downloads are proxied through the authenticated attachments
 * route, which fetches the blob server-side via {@link readUpload}.
 *
 * Requires `BLOB_READ_WRITE_TOKEN` (auto-injected when a Blob store is connected
 * to the Vercel project; set it locally for `next dev`).
 */
export async function saveUpload(buffer: Buffer, originalName: string): Promise<string> {
  const safe = `${Date.now()}-${Math.random().toString(36).slice(2)}-${originalName.replace(
    /[^a-zA-Z0-9._-]/g,
    "_",
  )}`;
  const blob = await put(`uploads/${safe}`, buffer, {
    access: "public",
    addRandomSuffix: false,
    token: env.BLOB_READ_WRITE_TOKEN,
  });
  return blob.url;
}

/** Best-effort removal of a stored blob, e.g. to avoid orphans when the DB write fails. */
export async function deleteUpload(storageKey: string): Promise<void> {
  await del(storageKey, { token: env.BLOB_READ_WRITE_TOKEN });
}

export async function readUpload(storageKey: string): Promise<Buffer> {
  // storageKey is a Blob URL produced by saveUpload (never user-supplied input).
  const res = await fetch(storageKey);
  if (!res.ok) throw new Error(`Blob fetch failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
