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
import type { ContactListResult } from "../types";
import {
  changeContactStatus,
  createContact,
  deleteContact,
  updateContact,
} from "../api/actions";

export const contactKeys = {
  all: ["contacts"] as const,
  lists: () => [...contactKeys.all, "list"] as const,
  list: (p: TableParams) => [...contactKeys.lists(), p] as const,
  detail: (id: string) => [...contactKeys.all, "detail", id] as const,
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

export function useContacts(params: TableParams) {
  return useQuery({
    queryKey: contactKeys.list(params),
    queryFn: async (): Promise<ContactListResult> => {
      const res = await fetch(`/api/contacts?${search(params)}`);
      if (!res.ok) throw new Error("Failed to load contacts");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof createContact>[0]) => unwrap(createContact(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.all });
      toast.success(t("actions.created"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof updateContact>[0]) => unwrap(updateContact(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.all });
      toast.success(t("actions.updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useChangeContactStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Parameters<typeof changeContactStatus>[0]) => unwrap(changeContactStatus(i)),
    onSuccess: () => qc.invalidateQueries({ queryKey: contactKeys.all }),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();
  const t = useT();
  return useMutation({
    mutationFn: (i: Parameters<typeof deleteContact>[0]) => unwrap(deleteContact(i)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: contactKeys.all });
      toast.success(t("actions.deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
