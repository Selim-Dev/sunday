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
import type { ApprovalListResult, ApprovalTab } from "../types";
import { cancelApproval, createApproval, decideApproval } from "../api/actions";

export const approvalKeys = {
  all: ["approvals"] as const,
  list: (tab: ApprovalTab, page: number) => [...approvalKeys.all, tab, page] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useApprovals(tab: ApprovalTab, page: number) {
  return useQuery({
    queryKey: approvalKeys.list(tab, page),
    queryFn: async (): Promise<ApprovalListResult> => {
      const res = await fetch(`/api/approvals?tab=${tab}&page=${page}`);
      if (!res.ok) throw new Error("Failed to load approvals");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useCreateApproval() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof createApproval>[0]) => unwrap(createApproval(i)),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: approvalKeys.all });
      toast.success(t(data.reused ? "approvals.alreadyPending" : "actions.created"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDecideApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Parameters<typeof decideApproval>[0]) => unwrap(decideApproval(i)),
    onSuccess: () => qc.invalidateQueries({ queryKey: approvalKeys.all }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useCancelApproval() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof cancelApproval>[0]) => unwrap(cancelApproval(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: approvalKeys.all });
      toast.success(t("actions.updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
