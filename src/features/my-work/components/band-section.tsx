"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { Badge } from "@/components/ui/badge";
import type { BandKey } from "../constants";
import type { AgendaItemDTO } from "../types";
import type { MyWorkListKey } from "../hooks/use-my-work";
import { AgendaRow } from "./agenda-row";

export function BandSection({
  band,
  items,
  listKey,
  includeDone,
}: {
  band: BandKey;
  items: AgendaItemDTO[];
  listKey: MyWorkListKey;
  includeDone: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(band !== "later");
  const overdue = band === "overdue";

  return (
    <section>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="hover:bg-hover focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-start outline-none transition-colors duration-150 focus-visible:ring-3"
      >
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-muted-foreground size-4 transition-transform duration-150",
            !open && "-rotate-90 rtl:rotate-90",
          )}
        />
        <span
          className={cn(
            "text-[11px] font-semibold tracking-wide uppercase",
            overdue ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {t(`myWork.bands.${band}`)}
        </span>
        <Badge
          variant="secondary"
          className={cn("tabular", overdue && "bg-destructive/12 text-destructive")}
        >
          {items.length}
        </Badge>
      </button>
      {open && (
        <div className="border-border divide-border bg-card mt-2 divide-y rounded-xl border">
          {items.map((item) => (
            <AgendaRow key={item.key} item={item} listKey={listKey} includeDone={includeDone} />
          ))}
        </div>
      )}
    </section>
  );
}
