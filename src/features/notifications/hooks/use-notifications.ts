"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActionResult } from "@/lib/errors";
import type { NotificationListResult } from "../api/queries";
import { markAllNotificationsRead, markNotificationRead } from "../api/actions";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (page: number, type?: string) =>
    [...notificationKeys.all, "list", page, type ?? "all"] as const,
  count: ["notifications", "count"] as const,
};

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useNotifications(page: number, type?: string) {
  return useQuery({
    queryKey: notificationKeys.list(page, type),
    queryFn: async (): Promise<NotificationListResult> => {
      const res = await fetch(
        `/api/notifications?page=${page}${type ? `&type=${encodeURIComponent(type)}` : ""}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.count,
    queryFn: async (): Promise<number> => {
      // `cache: "no-store"` matters as much as the server's header: a plain fetch is
      // served from the browser's HTTP cache, so the poll below would replay a stale
      // count forever.
      const res = await fetch("/api/notifications/count", { cache: "no-store" });
      if (!res.ok) return 0;
      return (await res.json()).count as number;
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(markNotificationRead({ id })),
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(markAllNotificationsRead(undefined)),
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
