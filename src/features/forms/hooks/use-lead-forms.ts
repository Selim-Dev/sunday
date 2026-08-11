"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { ActionFailure, type ActionResult } from "@/lib/errors";
import type { LeadFormListResult } from "../types";
import {
  createLeadForm,
  deleteLeadForm,
  toggleLeadForm,
  updateLeadForm,
} from "../api/actions";

export const leadFormKeys = {
  all: ["leadForms"] as const,
  list: () => [...leadFormKeys.all, "list"] as const,
};

// ActionFailure keeps fieldErrors alive so the builder can map slug conflicts.
async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new ActionFailure(res.error, res.fieldErrors);
  return res.data;
}

export function useLeadForms() {
  return useQuery({
    queryKey: leadFormKeys.list(),
    queryFn: async (): Promise<LeadFormListResult> => {
      const res = await fetch("/api/lead-forms");
      if (!res.ok) throw new Error("Failed to load forms");
      return res.json();
    },
  });
}

function mutation<I>(fn: (i: I) => Promise<ActionResult<unknown>>, msgKey?: string) {
  return function useLeadFormMutation() {
    const qc = useQueryClient();
    const t = useT();
    return useMutation({
      mutationFn: (i: I) => unwrap(fn(i)),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: leadFormKeys.all });
        if (msgKey) toast.success(t(msgKey));
      },
      onError: (e: Error) => toast.error(e.message),
    });
  };
}

export const useCreateLeadForm = mutation(createLeadForm, "forms.created");
export const useUpdateLeadForm = mutation(updateLeadForm, "forms.updated");
export const useDeleteLeadForm = mutation(deleteLeadForm, "forms.deleted");

export function useToggleLeadForm() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: { id: string; isActive: boolean }) => unwrap(toggleLeadForm(i)),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: leadFormKeys.all });
      toast.success(vars.isActive ? t("forms.enabled") : t("forms.disabled"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
