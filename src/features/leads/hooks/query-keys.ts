import type { TableParams } from "@/components/shared/data-table/use-table-params";

export const leadKeys = {
  all: ["leads"] as const,
  lists: () => [...leadKeys.all, "list"] as const,
  list: (params: TableParams) => [...leadKeys.lists(), params] as const,
  board: (filters: Record<string, string>) => [...leadKeys.all, "board", filters] as const,
  detail: (id: string) => [...leadKeys.all, "detail", id] as const,
};
