"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Plus,
  LayoutDashboard,
  Target,
  Contact as ContactIcon,
  Building2,
  TrendingUp,
  ListChecks,
  StickyNote,
} from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import type { SearchHit } from "@/features/search/api/search";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

const TYPE_ICON: Record<string, typeof Target> = {
  Lead: Target,
  Contact: ContactIcon,
  Account: Building2,
  Opportunity: TrendingUp,
  Task: ListChecks,
  Note: StickyNote,
};

export function GlobalSearch() {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const canCreate = {
    lead: useCan("lead", "create"),
    contact: useCan("contact", "create"),
    account: useCan("account", "create"),
    opportunity: useCan("opportunity", "create"),
    task: useCan("task", "create"),
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 200);
    return () => clearTimeout(id);
  }, [query]);

  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: async (): Promise<{ hits: SearchHit[] }> => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(debounced)}`);
      if (!res.ok) return { hits: [] };
      return res.json();
    },
    enabled: open && debounced.trim().length > 0,
  });

  const hits = data?.hits ?? [];
  // In-flight = the request is running OR the user has typed something the debounce
  // hasn't flushed yet. Used to show feedback instead of a premature "No results".
  const searching = query.trim().length > 0 && (isFetching || query !== debounced);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const createItems = [
    { href: "/leads/new", label: `${t("common.create")} ${t("nav.leads")}`, icon: Target, can: canCreate.lead },
    { href: "/contacts/new", label: `${t("common.create")} ${t("nav.contacts")}`, icon: ContactIcon, can: canCreate.contact },
    { href: "/accounts/new", label: `${t("common.create")} ${t("nav.accounts")}`, icon: Building2, can: canCreate.account },
    { href: "/opportunities/new", label: `${t("common.create")} ${t("nav.opportunities")}`, icon: TrendingUp, can: canCreate.opportunity },
    { href: "/tasks/new", label: `${t("common.create")} ${t("nav.tasks")}`, icon: ListChecks, can: canCreate.task },
  ].filter((c) => c.can);
  const navItems = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { href: "/leads", label: t("nav.leads"), icon: Target },
    { href: "/opportunities", label: t("nav.opportunities"), icon: TrendingUp },
    { href: "/tasks", label: t("nav.tasks"), icon: ListChecks },
  ];

  return (
    <>
      {/* Compact icon trigger under sm */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("common.search")}
        className="text-muted-foreground hover:bg-hover hover:text-foreground focus-visible:ring-ring ease-[--ease-spring] flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none sm:hidden"
      >
        <Search className="size-4" />
      </button>

      {/* Full search field on sm and up */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground border-border bg-surface-sunken hover:bg-hover hover:border-line-strong focus-visible:ring-ring hidden h-9 w-full max-w-md cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none sm:flex"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 text-start">{t("common.search")}…</span>
        <kbd className="bg-muted text-muted-foreground tabular pointer-events-none hidden rounded px-1.5 py-0.5 font-mono text-[10px] sm:inline">
          ⌘K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={`${t("common.search")}…`} value={query} onValueChange={setQuery} />
        <CommandList>
          {searching && (
            <div className="text-muted-foreground px-3 py-4 text-center text-sm">
              {t("common.loading")}
            </div>
          )}
          {!searching && <CommandEmpty>{t("common.noResults")}</CommandEmpty>}

          {hits.length > 0 && (
            <CommandGroup heading={t("common.search")}>
              {hits.map((h) => {
                const Icon = TYPE_ICON[h.type] ?? Target;
                return (
                  <CommandItem key={`${h.type}-${h.id}`} value={`${h.label} ${h.sublabel ?? ""} ${h.type}`} onSelect={() => go(h.href)}>
                    <Icon className="size-4" />
                    <span className="flex-1">{h.label}</span>
                    {h.sublabel && <span className="text-muted-foreground text-xs">{h.sublabel}</span>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}

          {createItems.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading={t("common.create")}>
                {createItems.map((c) => (
                  <CommandItem key={c.href} value={c.label} onSelect={() => go(c.href)}>
                    <Plus className="size-4" />
                    {c.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          <CommandSeparator />
          <CommandGroup heading={t("nav.workspace")}>
            {navItems.map((n) => (
              <CommandItem key={n.href} value={`go ${n.label}`} onSelect={() => go(n.href)}>
                <n.icon className="size-4" />
                {n.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
