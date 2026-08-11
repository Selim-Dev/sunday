"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { ActionFailure, type ActionResult } from "@/lib/errors";
import { gateFromError } from "@/features/approvals/gate";
import type { TableParams } from "@/components/shared/data-table/use-table-params";
import type { OpportunityDTO, OpportunityListResult } from "../types";
import type { OpportunityStage } from "@/lib/enums";
import {
  createOpportunity,
  deleteOpportunity,
  markLost,
  markWon,
  moveOpportunityStage,
  updateOpportunity,
} from "../api/actions";

export const opportunityKeys = {
  all: ["opportunities"] as const,
  lists: () => [...opportunityKeys.all, "list"] as const,
  list: (p: TableParams) => [...opportunityKeys.lists(), p] as const,
  board: (f: Record<string, string>) => [...opportunityKeys.all, "board", f] as const,
  detail: (id: string) => [...opportunityKeys.all, "detail", id] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new ActionFailure(res.error, res.fieldErrors);
  return res.data;
}

function search(params: TableParams) {
  const sp = new URLSearchParams();
  sp.set("page", String(params.page));
  sp.set("pageSize", String(params.pageSize));
  if (params.sort) sp.set("sort", params.sort);
  if (params.q) sp.set("q", params.q);
  for (const [k, v] of Object.entries(params.filters)) if (v) sp.set(k, v);
  return sp.toString();
}

export function useOpportunities(params: TableParams) {
  return useQuery({
    queryKey: opportunityKeys.list(params),
    queryFn: async (): Promise<OpportunityListResult> => {
      const res = await fetch(`/api/opportunities?${search(params)}`);
      if (!res.ok) throw new Error("Failed to load opportunities");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useOpportunityBoard(filters: Record<string, string>) {
  return useQuery({
    queryKey: opportunityKeys.board(filters),
    queryFn: async (): Promise<{ rows: OpportunityDTO[] }> => {
      const res = await fetch(`/api/opportunities/board?${new URLSearchParams(filters)}`);
      if (!res.ok) throw new Error("Failed to load pipeline");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useMoveStage(boardFilters: Record<string, string>) {
  const qc = useQueryClient();
  const key = opportunityKeys.board(boardFilters);
  return useMutation({
    mutationFn: (i: { id: string; stage: OpportunityStage }) => unwrap(moveOpportunityStage(i)),
    onMutate: async (i) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<{ rows: OpportunityDTO[] }>(key);
      if (prev) {
        qc.setQueryData<{ rows: OpportunityDTO[] }>(key, {
          rows: prev.rows.map((r) => (r.id === i.id ? { ...r, stage: i.stage } : r)),
        });
      }
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      // Approval-gate failures are surfaced by the gate dialog, not a toast.
      if (!gateFromError(e)) toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: opportunityKeys.all }),
  });
}

export function useCreateOpportunity() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof createOpportunity>[0]) => unwrap(createOpportunity(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: opportunityKeys.all });
      toast.success(t("actions.created"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateOpportunity() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof updateOpportunity>[0]) => unwrap(updateOpportunity(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: opportunityKeys.all });
      toast.success(t("actions.updated"));
    },
    // The edit form renders gate blocks as a localized banner — no raw toast.
    onError: (e: Error) => {
      if (!gateFromError(e)) toast.error(e.message);
    },
  });
}

export function useMarkWon() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof markWon>[0]) => unwrap(markWon(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: opportunityKeys.all });
      toast.success(t("actions.statusUpdated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useMarkLost() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof markLost>[0]) => unwrap(markLost(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: opportunityKeys.all });
      toast.success(t("actions.statusUpdated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteOpportunity() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof deleteOpportunity>[0]) => unwrap(deleteOpportunity(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: opportunityKeys.all });
      toast.success(t("actions.deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
