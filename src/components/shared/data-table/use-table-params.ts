"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_PAGE_SIZE } from "@/config/site";

export type TableParams = {
  page: number;
  pageSize: number;
  sort?: string; // "field" or "-field" (desc)
  q?: string;
  filters: Record<string, string>;
};

const RESERVED = new Set(["page", "pageSize", "sort", "q"]);

/** Reads table state from the URL and writes it back (shareable, back-safe). */
export function useTableParams(): TableParams & {
  setParam: (key: string, value: string | number | null) => void;
  setFilter: (key: string, value: string | null) => void;
  clearFilters: () => void;
  activeFilterCount: number;
} {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo<TableParams>(() => {
    const filters: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (!RESERVED.has(key) && value) filters[key] = value;
    });
    return {
      page: Number(searchParams.get("page") ?? 1),
      pageSize: Number(searchParams.get("pageSize") ?? DEFAULT_PAGE_SIZE),
      sort: searchParams.get("sort") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      filters,
    };
  }, [searchParams]);

  const push = useCallback(
    (next: URLSearchParams) => {
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [router, pathname],
  );

  const setParam = useCallback(
    (key: string, value: string | number | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value === null || value === "") next.delete(key);
      else next.set(key, String(value));
      if (key !== "page") next.delete("page"); // reset to page 1 on any change
      push(next);
    },
    [searchParams, push],
  );

  const setFilter = useCallback(
    (key: string, value: string | null) => setParam(key, value),
    [setParam],
  );

  const clearFilters = useCallback(() => {
    const next = new URLSearchParams();
    if (params.q) next.set("q", params.q);
    push(next);
  }, [params.q, push]);

  const activeFilterCount = Object.keys(params.filters).length;

  return { ...params, setParam, setFilter, clearFilters, activeFilterCount };
}
