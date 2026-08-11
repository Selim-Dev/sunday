"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { Column } from "@tanstack/react-table";
import { cn } from "@/lib/utils";

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: {
  column: Column<TData, TValue>;
  title: string;
  className?: string;
}) {
  if (!column.getCanSort()) {
    return <span className={cn("text-muted-foreground", className)}>{title}</span>;
  }

  const sorted = column.getIsSorted();

  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      className={cn(
        "text-muted-foreground hover:text-foreground -ms-1 inline-flex cursor-pointer items-center gap-1 rounded px-1 transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[sorted=true]:text-foreground",
        className,
      )}
      data-sorted={sorted ? "true" : undefined}
    >
      {title}
      {sorted === "asc" ? (
        <ArrowUp className="text-accent size-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown className="text-accent size-3.5" />
      ) : (
        <ChevronsUpDown className="size-3.5 opacity-50" />
      )}
    </button>
  );
}
