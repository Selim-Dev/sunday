"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import type { ActionResult } from "@/lib/errors";
import { updateTask } from "@/features/tasks/api/actions";
import { updateLead } from "@/features/leads/api/actions";
import { updateOpportunity } from "@/features/opportunities/api/actions";
import { taskKeys } from "@/features/tasks/hooks/use-tasks";
import { leadKeys } from "@/features/leads/hooks/query-keys";
import { opportunityKeys } from "@/features/opportunities/hooks/use-opportunities";
import type { AgendaItemDTO, CalendarResult } from "../types";
import { myWorkKeys } from "./use-my-work";

export const calendarKeys = {
  all: ["calendar"] as const,
  range: (p: { from: string; to: string; scope: string; kinds: string }) =>
    [...calendarKeys.all, "range", p] as const,
};

export type CalendarRangeKey = ReturnType<typeof calendarKeys.range>;

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useCalendar(p: { from: string; to: string; scope: string; kinds: string }) {
  return useQuery({
    queryKey: calendarKeys.range(p),
    queryFn: async (): Promise<CalendarResult> => {
      const sp = new URLSearchParams({ from: p.from, to: p.to, scope: p.scope, kinds: p.kinds });
      const res = await fetch(`/api/calendar?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load calendar");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * Reschedule via the existing entity actions so audit/history/timeline flow.
 * expectedCloseDate alone is not approval-gated — failures surface as a toast.
 */
export function useRescheduleAgendaItem(rangeKey: CalendarRangeKey) {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: ({ item, dateIso }: { item: AgendaItemDTO; dateIso: string }) => {
      if (item.kind === "task") return unwrap(updateTask({ id: item.id, patch: { dueDate: dateIso } }));
      if (item.kind === "followUp") {
        return unwrap(updateLead({ id: item.id, patch: { nextFollowUpAt: dateIso } }));
      }
      return unwrap(updateOpportunity({ id: item.id, patch: { expectedCloseDate: dateIso } }));
    },
    onMutate: async ({ item, dateIso }) => {
      await qc.cancelQueries({ queryKey: rangeKey });
      const prev = qc.getQueryData<CalendarResult>(rangeKey);
      if (prev) {
        qc.setQueryData<CalendarResult>(rangeKey, {
          ...prev,
          items: prev.items.map((i) => (i.key === item.key ? { ...i, date: dateIso } : i)),
        });
      }
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(rangeKey, ctx.prev);
      toast.error(e.message);
    },
    onSuccess: () => toast.success(t("calendar.rescheduled")),
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: calendarKeys.all });
      qc.invalidateQueries({ queryKey: myWorkKeys.all });
      const sourceKey =
        v.item.kind === "task"
          ? taskKeys.all
          : v.item.kind === "followUp"
            ? leadKeys.all
            : opportunityKeys.all;
      qc.invalidateQueries({ queryKey: sourceKey });
    },
  });
}
