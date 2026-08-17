"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { useUnreadCount } from "@/features/notifications/hooks/use-notifications";

export function NotificationBell() {
  const t = useT();
  const { data: count = 0 } = useUnreadCount();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={
        count > 0 ? `${t("nav.notifications")} (${count})` : t("nav.notifications")
      }
      className="relative cursor-pointer"
      nativeButton={false}
      render={<Link href="/notifications" />}
    >
      <Bell className="size-4" />
      {count > 0 && (
        <span className="bg-accent text-accent-foreground tabular absolute -end-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] leading-4 font-semibold">
          {/* Capped at 99, not 9: a real backlog runs to the dozens, and clamping
              that low makes a live count look frozen. */}
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Button>
  );
}
