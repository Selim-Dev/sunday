"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SessionProvider } from "@/components/providers/session-provider";
import type { SessionUser } from "@/lib/rbac";
import { useT } from "@/lib/i18n/provider";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { AppTopbar } from "@/components/shared/app-topbar";
import { cn } from "@/lib/utils";

const SIDEBAR_STORAGE_KEY = "sunday:sidebar-collapsed";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const t = useT();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  // Gate the width transition until after mount so the persisted state is
  // applied without animating on first paint.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Restore the persisted state and enable transitions in a single commit, so
    // the saved width is applied instantly on load (no animation) while later
    // user toggles still animate.
    const restore = () => {
      try {
        if (localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") setCollapsed(true);
      } catch {
        /* localStorage unavailable — keep the default */
      }
      setMounted(true);
    };
    restore();
  }, []);

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore persistence failures */
      }
      return next;
    });
  }

  // Move focus to the main region on route change for keyboard/screen-reader users.
  useEffect(() => {
    const main = document.getElementById("main-content");
    main?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <SessionProvider user={user}>
      <a
        href="#main-content"
        className="bg-surface-overlay text-foreground ring-ring sr-only absolute top-3 start-3 z-50 rounded-lg px-4 py-2 text-sm font-medium shadow-lg transition-colors duration-150 focus-visible:not-sr-only focus-visible:ring-2 focus-visible:outline-none"
      >
        {t("common.skipToContent")}
      </a>
      {/* Fixed-height shell: the sidebar and topbar stay put while only the
          main region scrolls. Pinning it with `fixed inset-0` (rather than a
          `h-svh` block in normal flow) keeps the document itself unscrollable,
          so reaching the end of the main region can't drag the whole shell up
          and leave a gap below the account footer. */}
      <div className="fixed inset-0 flex overflow-hidden">
        <aside
          className={cn(
            "bg-sidebar hidden h-full shrink-0 md:block",
            mounted && "transition-[width] duration-300 ease-out",
            collapsed ? "w-18" : "w-60",
          )}
        >
          <SidebarNav collapsed={collapsed} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopbar
            sidebarCollapsed={collapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main
            id="main-content"
            tabIndex={-1}
            // `overscroll-contain` stops wheel/touch momentum from chaining to
            // an ancestor once this region bottoms out — no rubber-band drift.
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    </SessionProvider>
  );
}
