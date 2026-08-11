"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAVIGATION } from "@/config/navigation";
import { useSessionUser } from "@/components/providers/session-provider";
import { can, parsePermission } from "@/lib/rbac";
import { useT } from "@/lib/i18n/provider";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PinnedItems } from "@/components/shared/pinned-items";
import { RecentItems } from "@/components/shared/recent-items";
import { SidebarUser } from "@/components/shared/sidebar-user";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  /** Icons-only rail; labels move into hover tooltips. */
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const user = useSessionUser();
  const t = useT();

  return (
    <TooltipProvider delay={0}>
      <div className="bg-sidebar text-sidebar-foreground flex h-full flex-col">
        <div
          className={cn(
            "border-sidebar-border flex h-16 items-center border-b",
            collapsed ? "justify-center px-0" : "p-4",
          )}
        >
          <Link
            href="/dashboard"
            onClick={onNavigate}
            aria-label="Sunnyday"
            className="focus-visible:ring-sidebar-ring rounded-lg transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
          >
            <BrandLogo variant="inverted" showWordmark={!collapsed} />
          </Link>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <nav
            className={cn(
              "flex flex-col gap-6 py-4",
              collapsed ? "px-2.5" : "px-3",
            )}
          >
            {NAVIGATION.map((section) => {
              const items = section.items.filter((item) => {
                if (!item.permission) return true;
                const [m, a] = parsePermission(item.permission);
                return can(user.permissions, m, a);
              });
              if (!items.length) return null;

              return (
                <div key={section.labelKey} className="flex flex-col gap-1">
                  {collapsed ? (
                    <span
                      aria-hidden
                      className="bg-sidebar-border/70 mx-auto mb-1 h-px w-7 rounded-full"
                    />
                  ) : (
                    <span className="text-sidebar-foreground/45 px-3 pb-1 text-[10px] font-semibold tracking-[0.14em] uppercase">
                      {t(section.labelKey)}
                    </span>
                  )}
                  {items.map((item) => {
                    const active = isActive(pathname, item.href);
                    const Icon = item.icon;
                    const label = t(item.labelKey);

                    const link = (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        aria-label={collapsed ? label : undefined}
                        className={cn(
                          "group focus-visible:ring-sidebar-ring relative flex items-center rounded-md text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none",
                          collapsed
                            ? "h-10 w-full justify-center"
                            : "gap-3 px-3 py-2",
                          active
                            ? "bg-[color-mix(in_oklab,var(--sidebar-primary)_10%,var(--sidebar-accent))] text-sidebar-accent-foreground font-medium shadow-[inset_0_1px_0_0_rgb(255_255_255/0.05)]"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        {active && (
                          <span className="bg-sidebar-primary absolute inset-y-1.5 start-0 w-1 rounded-e-full shadow-[0_0_10px_-1px_var(--sidebar-primary)]" />
                        )}
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active
                              ? "text-sidebar-primary"
                              : "text-sidebar-foreground/70",
                          )}
                          strokeWidth={1.75}
                        />
                        {!collapsed && label}
                      </Link>
                    );

                    if (!collapsed) return link;

                    return (
                      <Tooltip key={item.href}>
                        <TooltipTrigger render={link} />
                        <TooltipContent side="right" sideOffset={8}>
                          {label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              );
            })}
            {!collapsed && (
              <>
                <PinnedItems onNavigate={onNavigate} />
                <RecentItems onNavigate={onNavigate} />
              </>
            )}
          </nav>
        </ScrollArea>

        <div
          className={cn(
            "bg-sidebar border-sidebar-border shrink-0 border-t",
            collapsed ? "p-2" : "p-3",
          )}
        >
          <SidebarUser collapsed={collapsed} />
        </div>
      </div>
    </TooltipProvider>
  );
}
