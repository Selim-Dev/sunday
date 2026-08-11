"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Archive, ChevronDown, Tag as TagIcon, UserPlus } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import type { ActionResult } from "@/lib/errors";
import { useTagOptions } from "@/features/tags/hooks/use-tags";
import { bulkAddTag } from "@/features/tags/api/actions";
import type { TaggableModule } from "@/features/tags/schema";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export type BulkInput = {
  action: "status" | "owner" | "archive";
  status?: string;
  ownerId?: string;
};

export type TableBulkActionsProps = {
  count: number;
  clear: () => void;
  statusLabel: string;
  statusOptions: { value: string; label: string }[];
  canAssign?: boolean;
  canArchive?: boolean;
  run: (input: BulkInput) => Promise<ActionResult<unknown>>;
  onDone: () => void;
  /** When set (with selectedIds), shows an "Add tag" bulk action for this module. */
  tagModule?: TaggableModule;
  selectedIds?: string[];
};

export function TableBulkActions({
  count,
  clear,
  statusLabel,
  statusOptions,
  canAssign,
  canArchive,
  run,
  onDone,
  tagModule,
  selectedIds,
}: TableBulkActionsProps) {
  const t = useT();
  const [pending, start] = useTransition();
  const [assignOpen, setAssignOpen] = useState(false);
  const [tagOpen, setTagOpen] = useState(false);
  const tagOptions = useTagOptions();

  function addTag(tagId: string) {
    if (!tagModule || !selectedIds?.length) return;
    start(async () => {
      const res = await bulkAddTag({ module: tagModule, ids: selectedIds, tagId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`${count} ${t("common.updated")}`);
      setTagOpen(false);
      clear();
      onDone();
    });
  }

  function execute(input: BulkInput) {
    start(async () => {
      const res = await run(input);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const modified = (res.data as { modified?: number } | undefined)?.modified ?? count;
      toast.success(`${modified} ${t("common.updated")}`);
      clear();
      onDone();
    });
  }

  return (
    <>
      {statusOptions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" disabled={pending} />}>
            {statusLabel}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {statusOptions.map((s) => (
              <DropdownMenuItem key={s.value} onClick={() => execute({ action: "status", status: s.value })}>
                {s.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {canAssign && (
        <Popover open={assignOpen} onOpenChange={setAssignOpen}>
          <PopoverTrigger render={<Button variant="ghost" size="sm" disabled={pending} />}>
            <UserPlus className="size-4" />
            {t("common.assign")}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-60">
            <RemoteSelect
              endpoint="/api/users/options"
              placeholder={t("common.owner")}
              onChange={(ownerId) => {
                if (ownerId) {
                  setAssignOpen(false);
                  execute({ action: "owner", ownerId });
                }
              }}
            />
          </PopoverContent>
        </Popover>
      )}

      {tagModule && tagOptions.length > 0 && (
        <Popover open={tagOpen} onOpenChange={setTagOpen}>
          <PopoverTrigger render={<Button variant="ghost" size="sm" disabled={pending} />}>
            <TagIcon className="size-4" />
            {t("tags.tags")}
          </PopoverTrigger>
          <PopoverContent align="start" className="max-h-64 w-52 overflow-y-auto p-1">
            {tagOptions.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => addTag(o.value)}
                disabled={pending}
                className="hover:bg-hover w-full cursor-pointer truncate rounded px-2 py-1.5 text-start text-sm outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
              >
                {o.label}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      )}

      {canArchive && (
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="sm" disabled={pending} />}>
            <Archive className="size-4" />
            {t("common.archive")}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t("common.archive")} {count}?
              </AlertDialogTitle>
              <AlertDialogDescription>{t("common.bulkArchiveHint")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={() => execute({ action: "archive" })}>
                {t("common.archive")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
