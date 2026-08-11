"use client";

import { useQuery } from "@tanstack/react-query";

export type TagOption = { value: string; label: string };

/** Fetches all tags as FilterBar options. Cached under the shared ["tags"] key. */
export function useTagOptions(): TagOption[] {
  const { data } = useQuery({
    queryKey: ["tags"],
    queryFn: async (): Promise<{ tags: { id: string; name: string }[] }> => {
      const res = await fetch("/api/tags");
      if (!res.ok) return { tags: [] };
      return res.json();
    },
    staleTime: 60_000,
  });
  return (data?.tags ?? []).map((t) => ({ value: t.id, label: t.name }));
}
