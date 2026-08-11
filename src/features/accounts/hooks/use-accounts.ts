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
import type { TableParams } from "@/components/shared/data-table/use-table-params";
import type { AccountListResult } from "../types";
import {
  changeAccountStatus,
  createAccount,
  deleteAccount,
  updateAccount,
} from "../api/actions";

export const accountKeys = {
  all: ["accounts"] as const,
  lists: () => [...accountKeys.all, "list"] as const,
  list: (p: TableParams) => [...accountKeys.lists(), p] as const,
  detail: (id: string) => [...accountKeys.all, "detail", id] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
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

export function useAccounts(params: TableParams) {
  return useQuery({
    queryKey: accountKeys.list(params),
    queryFn: async (): Promise<AccountListResult> => {
      const res = await fetch(`/api/accounts?${search(params)}`);
      if (!res.ok) throw new Error("Failed to load accounts");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof createAccount>[0]) => unwrap(createAccount(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: accountKeys.all });
      toast.success(t("actions.created"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof updateAccount>[0]) => unwrap(updateAccount(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: accountKeys.all });
      toast.success(t("actions.updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useChangeAccountStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Parameters<typeof changeAccountStatus>[0]) => unwrap(changeAccountStatus(i)),
    onSuccess: () => qc.invalidateQueries({ queryKey: accountKeys.all }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof deleteAccount>[0]) => unwrap(deleteAccount(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: accountKeys.all });
      toast.success(t("actions.deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
