"use client";

import { useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { GlobalSearch } from "@/components/shared/global-search";
import { QuickCreate } from "@/components/shared/quick-create";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { NotificationBell } from "@/components/shared/notification-bell";
import { UserMenu } from "@/components/shared/user-menu";

export function AppTopbar({
  sidebarCollapsed = false,
  onToggleSidebar,
}: {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}) {
  const t = useT();
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleLabel = t(
    sidebarCollapsed ? "nav.expandSidebar" : "nav.collapseSidebar",
  );

  return (
    <header className="border-border/80 bg-background/85 supports-backdrop-filter:bg-background/75 sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur">
      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="cursor-pointer md:hidden"
              aria-label={t("nav.workspace")}
            />
          }
        >
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar collapse/expand — the standard top-bar trigger */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleSidebar}
        aria-label={toggleLabel}
        title={toggleLabel}
        className="text-muted-foreground hover:text-foreground -ms-1 hidden cursor-pointer md:inline-flex"
      >
        {sidebarCollapsed ? (
          <PanelLeftOpen className="size-5 rtl:rotate-180" />
        ) : (
          <PanelLeftClose className="size-5 rtl:rotate-180" />
        )}
      </Button>

      <div className="flex flex-1 justify-center px-2">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-1">
        <QuickCreate />
        <NotificationBell />
        <ThemeToggle />
        <LocaleSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
