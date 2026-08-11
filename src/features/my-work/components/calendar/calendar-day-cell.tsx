"use client";

import { useDroppable } from "@dnd-kit/core";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { AgendaItemDTO } from "../../types";
import { dayKey } from "../../lib/calendar-grid";
import { EventChip } from "./event-chip";

export function CalendarDayCell({
  day,
  items,
  onReschedule,
  outside = false,
  maxChips,
  scrollable = false,
  className,
}: {
  day: Date;
  items: AgendaItemDTO[];
  onReschedule: (item: AgendaItemDTO, dateIso: string) => void;
  outside?: boolean;
  maxChips: number;
  /** Week view: chips scroll inside the tall column instead of collapsing to "+N more". */
  scrollable?: boolean;
  className?: string;
}) {
  const t = useT();
  const fmt = useFormat();
  const key = dayKey(day);
  const { setNodeRef, isOver } = useDroppable({ id: `day:${key}` });
  const today = key === dayKey(new Date());
  const visible = Number.isFinite(maxChips) ? items.slice(0, maxChips) : items;
  const hidden = items.length - visible.length;

  const chips = visible.map((item) => (
    <EventChip key={item.key} item={item} onReschedule={onReschedule} />
  ));

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "border-border flex min-h-24 min-w-0 flex-col gap-1 p-1 ring-1 ring-transparent transition-[background-color,box-shadow] duration-150",
        outside && "bg-surface-sunken/50",
        today && "ring-accent/40 ring-1",
        isOver && "bg-selected ring-accent/60 ring-2",
        className,
      )}
    >
      <div className="flex items-center">
        {today ? (
          <span className="tabular bg-accent text-accent-foreground grid size-5 place-items-center rounded-full text-[11px] font-semibold">
            {format(day, "d")}
          </span>
        ) : (
          <span
            className={cn(
              "tabular px-0.5 text-xs",
              outside ? "text-muted-foreground/50" : "text-muted-foreground",
            )}
          >
            {format(day, "d")}
          </span>
        )}
      </div>
      {scrollable ? (
        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-1 pe-1">{chips}</div>
        </ScrollArea>
      ) : (
        <>
          {chips}
          {hidden > 0 && (
            <Popover>
              <PopoverTrigger
                render={<Button variant="ghost" size="xs" className="w-full justify-start" />}
              >
                {`+${hidden} ${t("calendar.more")}`}
              </PopoverTrigger>
              <PopoverContent aria-label={t("calendar.dayItems")} className="w-72 p-2">
                <p className="text-muted-foreground mb-2 text-[11px] font-semibold tracking-wide uppercase">
                  {fmt.date(day)}
                </p>
                <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {/* Only the overflow items — the visible chips already own their
                      draggable id, so re-rendering them here would collide. */}
                  {items.slice(visible.length).map((item) => (
                    <EventChip
                      key={item.key}
                      item={item}
                      onReschedule={onReschedule}
                      dragDisabled
                    />
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </>
      )}
    </div>
  );
}
