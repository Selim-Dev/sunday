"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { ActionFailure, type ActionResult } from "@/lib/errors";
import { gateFromError } from "@/features/approvals/gate";
import { leadKeys } from "./query-keys";
import type { LeadStatus } from "@/lib/enums";
import type { LeadDTO } from "../types";
import {
  assignLead,
  changeLeadStatus,
  createLead,
  deleteLead,
  updateLead,
} from "../api/actions";
import { convertLead } from "../api/convert";

type LeadStatusInput = { id: string; status: LeadStatus };

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new ActionFailure(res.error, res.fieldErrors);
  return res.data;
}

export function useCreateLead() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (input: Parameters<typeof createLead>[0]) => unwrap(createLead(input)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: leadKeys.all });
      toast.success(t("actions.created"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateLead() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (input: Parameters<typeof updateLead>[0]) => unwrap(updateLead(input)),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: leadKeys.all });
      const id = (v as { id?: string }).id;
      if (id) qc.invalidateQueries({ queryKey: leadKeys.detail(id) });
      toast.success(t("actions.updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAssignLead() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (input: Parameters<typeof assignLead>[0]) => unwrap(assignLead(input)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: leadKeys.all });
      toast.success(t("actions.assigned"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (input: Parameters<typeof deleteLead>[0]) => unwrap(deleteLead(input)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: leadKeys.all });
      toast.success(t("actions.deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useConvertLead() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (input: Parameters<typeof convertLead>[0]) => unwrap(convertLead(input)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: leadKeys.all });
      toast.success(t("actions.converted"));
    },
    // Approval-gate failures are surfaced by the gate dialog, not a toast.
    onError: (e: Error) => {
      if (!gateFromError(e)) toast.error(e.message);
    },
  });
}

/** Optimistic status change for the Kanban board. */
export function useChangeLeadStatus(boardFilters: Record<string, string>) {
  const qc = useQueryClient();
  const key = leadKeys.board(boardFilters);
  return useMutation({
    mutationFn: (input: LeadStatusInput) => unwrap(changeLeadStatus(input)),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<{ rows: LeadDTO[] }>(key);
      if (prev) {
        qc.setQueryData<{ rows: LeadDTO[] }>(key, {
          rows: prev.rows.map((r) => (r.id === input.id ? { ...r, status: input.status } : r)),
        });
      }
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      // Conversion-approval failures are surfaced by the board's gate dialog, not a toast.
      if (!gateFromError(e)) toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: leadKeys.all }),
  });
}
