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
import type { GoalPeriod } from "../constants";
import type { GoalsPageResult } from "../types";
import { createGoal, deleteGoal, updateGoal } from "../api/actions";

export const goalKeys = {
  all: ["goals"] as const,
  list: (p: { periodType: string; date: string }) => [...goalKeys.all, "list", p] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useGoals(p: { periodType: GoalPeriod; date: string }) {
  return useQuery({
    queryKey: goalKeys.list(p),
    queryFn: async (): Promise<GoalsPageResult> => {
      const sp = new URLSearchParams({ periodType: p.periodType, date: p.date });
      const res = await fetch(`/api/goals?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load goals");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

function mutation<I>(fn: (i: I) => Promise<ActionResult<unknown>>, msgKey: string) {
  return function useGoalMutation() {
    const qc = useQueryClient();
    const t = useT();
    return useMutation({
      mutationFn: (i: I) => unwrap(fn(i)),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: goalKeys.all });
        toast.success(t(msgKey));
      },
      onError: (e: Error) => toast.error(e.message),
    });
  };
}

export const useCreateGoal = mutation(createGoal, "actions.created");
export const useUpdateGoal = mutation(updateGoal, "actions.updated");
export const useDeleteGoal = mutation(deleteGoal, "actions.deleted");
