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
import type { TaskBucket, TaskListResult } from "../types";
import {
  changeTaskStatus,
  completeTask,
  createTask,
  deleteTask,
  restoreTask,
  updateTask,
} from "../api/actions";

export const taskKeys = {
  all: ["tasks"] as const,
  list: (params: Record<string, unknown>) => [...taskKeys.all, "list", params] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useTasks(params: { bucket: TaskBucket; page: number; pageSize: number; q?: string; sort?: string }) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: async (): Promise<TaskListResult> => {
      const sp = new URLSearchParams();
      sp.set("bucket", params.bucket);
      sp.set("page", String(params.page));
      sp.set("pageSize", String(params.pageSize));
      if (params.q) sp.set("q", params.q);
      if (params.sort) sp.set("sort", params.sort);
      const res = await fetch(`/api/tasks?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load tasks");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

function mutation<I>(fn: (i: I) => Promise<ActionResult<unknown>>, msgKey?: string) {
  return function useTaskMutation() {
    const qc = useQueryClient();
    const t = useT();
    return useMutation({
      mutationFn: (i: I) => unwrap(fn(i)),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: taskKeys.all });
        if (msgKey) toast.success(t(msgKey));
      },
      onError: (e: Error) => toast.error(e.message),
    });
  };
}

export const useCreateTask = mutation(createTask, "actions.created");
export const useUpdateTask = mutation(updateTask, "actions.updated");
export const useChangeTaskStatus = mutation(changeTaskStatus);
export const useCompleteTask = mutation(completeTask, "actions.completed");
export const useDeleteTask = mutation(deleteTask, "actions.deleted");
export const useRestoreTask = mutation(restoreTask, "actions.restored");
