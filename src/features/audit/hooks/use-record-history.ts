"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { HISTORY_URL_SEGMENT, type HistoryEntityType } from "../constants";
import type { RecordHistoryResult } from "../api/record-history";

export const recordHistoryKeys = {
  all: ["audit", "history"] as const,
  record: (type: HistoryEntityType, id: string) => [...recordHistoryKeys.all, type, id] as const,
};

export function useRecordHistory(entityType: HistoryEntityType, recordId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: recordHistoryKeys.record(entityType, recordId),
    queryFn: async ({ pageParam }): Promise<RecordHistoryResult> => {
      const sp = new URLSearchParams({ limit: "20" });
      if (pageParam) sp.set("before", pageParam);
      const res = await fetch(`/api/records/${HISTORY_URL_SEGMENT[entityType]}/${recordId}/history?${sp}`);
      if (!res.ok) throw new Error("Failed to load history");
      return res.json();
    },
    initialPageParam: "",
    getNextPageParam: (last) => last.nextBefore ?? undefined,
    enabled,
    // "always" would sequentially refetch every loaded page on each re-expand;
    // the global 30s staleTime is fresh enough for an audit trail.
    staleTime: 30_000,
  });
}
