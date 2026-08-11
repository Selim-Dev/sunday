"use client";

import { addDays } from "date-fns";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import type { ActionResult } from "@/lib/errors";
import { completeTask } from "@/features/tasks/api/actions";
import { updateLead } from "@/features/leads/api/actions";
import { taskKeys } from "@/features/tasks/hooks/use-tasks";
import { leadKeys } from "@/features/leads/hooks/query-keys";
import { BAND_KEYS, type AgendaKind, type AgendaScope } from "../constants";
import type { AgendaItemDTO, MyWorkResult } from "../types";
import { calendarKeys } from "./use-calendar";

export const myWorkKeys = {
  all: ["my-work"] as const,
  list: (p: { scope: string; done: string }) => [...myWorkKeys.all, "list", p] as const,
};

export type MyWorkListKey = ReturnType<typeof myWorkKeys.list>;

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useMyWork(p: { scope: AgendaScope; done: "0" | "1" }) {
  return useQuery({
    queryKey: myWorkKeys.list(p),
    queryFn: async (): Promise<MyWorkResult> => {
      const sp = new URLSearchParams({ scope: p.scope, done: p.done });
      const res = await fetch(`/api/my-work?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load my work");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

/** Apply `patch` to (or remove) one item across bands, keeping `total` in sync. */
function patchItem(
  prev: MyWorkResult,
  kind: AgendaKind,
  id: string,
  patch: Partial<AgendaItemDTO> | null,
): MyWorkResult {
  const bands = { ...prev.bands };
  let total = prev.total;
  for (const band of BAND_KEYS) {
    const idx = bands[band].findIndex((i) => i.kind === kind && i.id === id);
    if (idx === -1) continue;
    if (patch) {
      bands[band] = bands[band].map((i, j) => (j === idx ? { ...i, ...patch } : i));
    } else {
      bands[band] = bands[band].filter((_, j) => j !== idx);
      total -= 1;
    }
  }
  return { ...prev, bands, total };
}

export function useCompleteAgendaTask(listKey: MyWorkListKey, includeDone: boolean) {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: { id: string }) => unwrap(completeTask(i)),
    onMutate: async (i) => {
      await qc.cancelQueries({ queryKey: listKey });
      const prev = qc.getQueryData<MyWorkResult>(listKey);
      if (prev) {
        qc.setQueryData<MyWorkResult>(
          listKey,
          patchItem(
            prev,
            "task",
            i.id,
            includeDone ? { done: true, status: "completed", draggable: false } : null,
          ),
        );
      }
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(listKey, ctx.prev);
      toast.error(e.message);
    },
    onSuccess: () => toast.success(t("actions.completed")),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: myWorkKeys.all });
      qc.invalidateQueries({ queryKey: calendarKeys.all });
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useSnoozeFollowUp(listKey: MyWorkListKey) {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) =>
      unwrap(
        updateLead({ id, patch: { nextFollowUpAt: addDays(new Date(), days).toISOString() } }),
      ),
    // Remove from its band optimistically — the server re-buckets on refetch.
    onMutate: async (i) => {
      await qc.cancelQueries({ queryKey: listKey });
      const prev = qc.getQueryData<MyWorkResult>(listKey);
      if (prev) qc.setQueryData<MyWorkResult>(listKey, patchItem(prev, "followUp", i.id, null));
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(listKey, ctx.prev);
      toast.error(e.message);
    },
    onSuccess: () => toast.success(t("actions.updated")),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: myWorkKeys.all });
      qc.invalidateQueries({ queryKey: calendarKeys.all });
      qc.invalidateQueries({ queryKey: leadKeys.all });
    },
  });
}
