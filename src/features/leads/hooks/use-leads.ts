"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { leadKeys } from "./query-keys";
import type { TableParams } from "@/components/shared/data-table/use-table-params";
import type { LeadDTO, LeadListResult } from "../types";

function paramsToSearch(params: TableParams): string {
  const sp = new URLSearchParams();
  sp.set("page", String(params.page));
  sp.set("pageSize", String(params.pageSize));
  if (params.sort) sp.set("sort", params.sort);
  if (params.q) sp.set("q", params.q);
  for (const [k, v] of Object.entries(params.filters)) if (v) sp.set(k, v);
  return sp.toString();
}

export function useLeads(params: TableParams) {
  return useQuery({
    queryKey: leadKeys.list(params),
    queryFn: async (): Promise<LeadListResult> => {
      const res = await fetch(`/api/leads?${paramsToSearch(params)}`);
      if (!res.ok) throw new Error("Failed to load leads");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useLeadBoard(filters: Record<string, string>) {
  return useQuery({
    queryKey: leadKeys.board(filters),
    queryFn: async (): Promise<{ rows: LeadDTO[] }> => {
      const sp = new URLSearchParams(filters);
      const res = await fetch(`/api/leads/board?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load board");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}
