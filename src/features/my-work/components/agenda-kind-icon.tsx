import { CalendarClock, ListTodo, Stamp, TrendingUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgendaKind } from "../constants";

const KIND_ICON: Record<AgendaKind, LucideIcon> = {
  task: ListTodo,
  followUp: CalendarClock,
  approval: Stamp,
  opportunity: TrendingUp,
};

export function AgendaKindIcon({ kind, className }: { kind: AgendaKind; className?: string }) {
  const Icon = KIND_ICON[kind];
  return (
    <Icon aria-hidden="true" className={cn("text-muted-foreground size-4 shrink-0", className)} />
  );
}
