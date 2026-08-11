"use client";

import { useState } from "react";
import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/lib/i18n/provider";
import { getStatusMeta, TONE_CLASS } from "@/config/status";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { dateFnsLocale } from "@/features/goals/period";
import { KIND_MODULE } from "../../constants";
import type { AgendaItemDTO } from "../../types";
import { rescheduleIso } from "../../lib/calendar-grid";
import { AgendaKindIcon } from "../agenda-kind-icon";

export function EventChip({
  item,
  onReschedule,
  ghost = false,
  dragDisabled = false,
}: {
  item: AgendaItemDTO;
  onReschedule?: (item: AgendaItemDTO, dateIso: string) => void;
  /** Static DragOverlay rendering — no interactions, no droppable/draggable wiring. */
  ghost?: boolean;
  /** Renders the chip without drag (e.g. inside the "+N more" popover). */
  dragDisabled?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const canEdit = useCan(KIND_MODULE[item.kind], "edit");
  const [pickerOpen, setPickerOpen] = useState(false);

  const movable = item.draggable && canEdit && Boolean(onReschedule);
  const draggable = movable && !ghost && !dragDisabled;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: ghost ? `${item.key}:ghost` : item.key,
    disabled: !draggable,
  });
  const tone = getStatusMeta(item.statusEntity, item.status)?.tone ?? "steel";

  return (
    <>
      <div
        ref={draggable ? setNodeRef : undefined}
        {...(draggable ? { ...attributes, ...listeners } : {})}
        className={cn(
          "group/chip flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs",
          TONE_CLASS[tone],
          draggable &&
            "focus-visible:ring-ring/50 touch-none cursor-grab outline-none transition-[opacity,box-shadow] duration-150 focus-visible:ring-3",
          isDragging && "cursor-grabbing opacity-40",
          ghost && "cursor-grabbing",
        )}
      >
        <AgendaKindIcon kind={item.kind} className="size-3 text-current" />
        <Link href={item.href} className="min-w-0 flex-1 truncate font-medium hover:underline">
          {item.title}
        </Link>
        {!ghost && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("common.actions")}
                  className="size-4 opacity-0 group-hover/chip:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:size-8 [@media(hover:none)]:opacity-100"
                />
              }
            >
              <MoreHorizontal className="size-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem render={<Link href={item.href} />}>
                {t("common.open")}
              </DropdownMenuItem>
              {movable && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setPickerOpen(true)}>
                    {t("calendar.moveToDate")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {movable && !ghost && (
        <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
          <DialogContent className="w-fit sm:max-w-fit">
            <DialogHeader>
              <DialogTitle className="font-display">{t("calendar.moveToDate")}</DialogTitle>
            </DialogHeader>
            <Calendar
              mode="single"
              locale={dateFnsLocale(locale)}
              selected={item.date ? new Date(item.date) : undefined}
              onSelect={(d) => {
                if (!d) return;
                onReschedule?.(item, rescheduleIso(item, d));
                setPickerOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
