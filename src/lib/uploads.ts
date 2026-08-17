import "server-only";
import { put, del, get } from "@vercel/blob";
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
 * Persist an upload to Vercel Blob and return its pathname as the storage key.
 *
 * Blobs are written private: an attachment is only ever served by the
 * authenticated attachments route, which reads it server-side via
 * {@link readUpload}, so there is no reason for the object to be reachable by
 * URL. The pathname is stored on the Attachment doc and never sent to a client.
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
    access: "private",
    addRandomSuffix: false,
    token: env.BLOB_READ_WRITE_TOKEN,
  });
  return blob.pathname;
}

/** Best-effort removal of a stored blob, e.g. to avoid orphans when the DB write fails. */
export async function deleteUpload(storageKey: string): Promise<void> {
  await del(storageKey, { token: env.BLOB_READ_WRITE_TOKEN });
}

export async function readUpload(storageKey: string): Promise<Buffer> {
  // storageKey is produced by saveUpload (never user-supplied input). Attachments
  // stored before the switch to private blobs hold the public URL rather than a
  // pathname; those stay readable over plain fetch.
  if (/^https?:\/\//i.test(storageKey)) {
    const res = await fetch(storageKey);
    if (!res.ok) throw new Error(`Blob fetch failed: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }

  const result = await get(storageKey, {
    access: "private",
    token: env.BLOB_READ_WRITE_TOKEN,
  });
  if (result?.statusCode !== 200) throw new Error("Blob not found");
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}
