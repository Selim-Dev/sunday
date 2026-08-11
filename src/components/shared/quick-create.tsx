"use client";

import Link from "next/link";
import { Plus, Target, Contact as ContactIcon, Building2, TrendingUp, ListChecks } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import type { ModuleKey } from "@/config/rbac.config";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ITEMS: { module: ModuleKey; href: string; navKey: string; icon: typeof Target }[] = [
  { module: "lead", href: "/leads/new", navKey: "nav.leads", icon: Target },
  { module: "contact", href: "/contacts/new", navKey: "nav.contacts", icon: ContactIcon },
  { module: "account", href: "/accounts/new", navKey: "nav.accounts", icon: Building2 },
  { module: "opportunity", href: "/opportunities/new", navKey: "nav.opportunities", icon: TrendingUp },
  { module: "task", href: "/tasks/new", navKey: "nav.tasks", icon: ListChecks },
];

export function QuickCreate() {
  const t = useT();
  const can = {
    lead: useCan("lead", "create"),
    contact: useCan("contact", "create"),
    account: useCan("account", "create"),
    opportunity: useCan("opportunity", "create"),
    task: useCan("task", "create"),
  } as Record<ModuleKey, boolean>;

  const items = ITEMS.filter((i) => can[i.module]);
  if (items.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="cursor-pointer"
            aria-label={t("common.create")}
          />
        }
      >
        <Plus className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {items.map((i) => (
          <DropdownMenuItem key={i.href} render={<Link href={i.href} />}>
            <i.icon className="size-4" />
            {t(i.navKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
