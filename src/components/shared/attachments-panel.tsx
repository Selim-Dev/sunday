"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Paperclip, Trash2, Upload } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { deleteAttachment } from "@/features/attachments/api/actions";
import type { AttachmentDTO } from "@/features/attachments/api/queries";
import { Button } from "@/components/ui/button";

function humanSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function AttachmentsPanel({
  relatedType,
  relatedId,
  attachments,
}: {
  relatedType: string;
  relatedId: string;
  attachments: AttachmentDTO[];
}) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("relatedType", relatedType);
      fd.append("relatedId", relatedId);
      const res = await fetch("/api/upload", { method: "POST", body: fd });

      // A rejected upload doesn't always carry a JSON body — the host cuts
      // oversized requests off with a bare 413, and a crashed route returns an
      // HTML error page. Parsing blind would report "Unexpected end of JSON
      // input" and bury the real reason.
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(
          data?.error ??
            (res.status === 413 ? t("common.uploadTooLarge") : `${t("common.uploadFailed")} (${res.status})`),
        );
      }
      toast.success(file.name);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.uploadFailed"));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function remove(id: string) {
    start(async () => {
      const res = await deleteAttachment({ id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <input ref={inputRef} type="file" className="hidden" onChange={onFile} />
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        <Upload className="size-4" />
        {uploading ? t("common.saving") : `${t("common.add")} ${t("common.attachments").toLowerCase()}`}
      </Button>

      <ul className="space-y-1.5">
        {attachments.map((a) => (
          <li
            key={a.id}
            className="group border-border hover:bg-hover flex items-center gap-2 rounded-md border px-2.5 py-1.5 transition-colors duration-150"
          >
            <Paperclip className="text-muted-foreground size-3.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{a.fileName}</p>
              <p className="text-muted-foreground font-mono text-[11px]">
                {humanSize(a.sizeBytes)} · {a.uploadedBy?.name ?? "—"} · {fmt.relative(a.createdAt)}
              </p>
            </div>
            <a
              href={`/api/attachments/${a.id}`}
              className="text-muted-foreground hover:text-foreground focus-visible:text-foreground focus-visible:ring-ring/50 rounded-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2"
              aria-label={t("common.view")}
            >
              <Download className="size-4" />
            </a>
            <button
              onClick={() => remove(a.id)}
              disabled={pending}
              className="text-muted-foreground/40 hover:text-destructive focus-visible:text-destructive focus-visible:ring-ring/50 rounded-sm transition-colors duration-150 group-hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2"
              aria-label={t("common.delete")}
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
        {attachments.length === 0 && (
          <li className="text-muted-foreground py-3 text-center text-sm">{t("common.noResults")}</li>
        )}
      </ul>
    </div>
  );
}
