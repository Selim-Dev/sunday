"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2, ChevronsUpDown } from "lucide-react";
import { logout } from "@/features/auth/api/logout";
import { useSessionUser } from "@/components/providers/session-provider";
import { useT } from "@/lib/i18n/provider";
import { ROLE_LABEL_KEYS } from "@/config/rbac.config";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Pinned account chip at the bottom of the sidebar — identity + sign out. */
export function SidebarUser({ collapsed = false }: { collapsed?: boolean }) {
  const user = useSessionUser();
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const roleLabel = t(ROLE_LABEL_KEYS[user.roleKey]);

  function signOut() {
    startTransition(async () => {
      await logout();
      router.push("/login");
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={user.name}
            title={collapsed ? `${user.name} · ${roleLabel}` : undefined}
            className={cn(
              "group hover:bg-sidebar-accent focus-visible:ring-sidebar-ring flex w-full cursor-pointer items-center rounded-lg outline-none transition-colors duration-150 focus-visible:ring-2",
              collapsed ? "justify-center p-1.5" : "gap-3 p-2",
            )}
          />
        }
      >
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs font-semibold">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 text-start">
              <span className="text-sidebar-foreground block truncate text-sm font-medium">
                {user.name}
              </span>
              <span className="text-sidebar-foreground/55 block truncate text-xs">
                {roleLabel}
              </span>
            </span>
            <ChevronsUpDown
              className="text-sidebar-foreground/45 size-4 shrink-0"
              aria-hidden
            />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align={collapsed ? "center" : "end"}
        sideOffset={8}
        className="min-w-56"
      >
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="font-medium">{user.name}</span>
          <span className="text-muted-foreground text-xs font-normal">{user.email}</span>
          <span className="text-amber-ink mt-1 text-[11px] font-medium">{roleLabel}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onClick={(e) => {
            e.preventDefault();
            signOut();
          }}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
          {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
