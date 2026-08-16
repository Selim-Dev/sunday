"use client";

import { useEffect, useState } from "react";
import { Archive, Search, X } from "lucide-react";
import { useTableParams } from "./data-table/use-table-params";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { SavedViewsMenu } from "@/components/shared/saved-views-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type FilterOption = { value: string; label: string };
export type FilterDef = { key: string; label: string; options: FilterOption[] };

const ALL = "__all";

export function FilterBar({
  filters,
  searchPlaceholder,
  actions,
  archivable,
  module,
}: {
  filters?: FilterDef[];
  searchPlaceholder?: string;
  actions?: React.ReactNode;
  archivable?: boolean;
  /** When set, shows the Saved Views menu for this module. */
  module?: string;
}) {
  const t = useT();
  const params = useTableParams();
  const [q, setQ] = useState(params.q ?? "");

  // Resync the local search box when the URL query changes externally — e.g. when a
  // saved view is applied or filters are cleared. Uses the "adjust state during render"
  // pattern (not an effect) so the stale debounced value below can't overwrite the
  // freshly-applied query, and there's no extra render pass.
  const [lastParamQ, setLastParamQ] = useState(params.q ?? "");
  if ((params.q ?? "") !== lastParamQ) {
    setLastParamQ(params.q ?? "");
    setQ(params.q ?? "");
  }

  useEffect(() => {
    const id = setTimeout(() => {
      if ((params.q ?? "") !== q) params.setParam("q", q || null);
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full max-w-xs">
        <Search className="text-muted-foreground absolute start-2.5 top-1/2 size-4 -translate-y-1/2" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchPlaceholder ?? `${t("common.search")}…`}
          className="ps-8"
        />
      </div>

      {filters?.map((f) => {
        const current = params.filters[f.key] ?? ALL;
        const active = current !== ALL;
        return (
          <Select
            key={f.key}
            value={current}
            onValueChange={(v) => params.setFilter(f.key, v === ALL ? null : v)}
          >
            {/* The trigger always names the dimension it filters, so the bar stays
                readable at a glance. Base UI renders the raw value unless `children`
                formats it — without this the ALL sentinel leaks through as "__all". */}
            <SelectTrigger
              aria-label={f.label}
              className={cn(
                "h-8 w-auto min-w-32 max-w-56",
                active && "border-primary/40 bg-primary/5",
              )}
            >
              <SelectValue>
                {(value: string) => (
                  <>
                    <span className="text-muted-foreground shrink-0">{f.label}:</span>
                    <span
                      className={cn(
                        "truncate",
                        active ? "text-foreground font-medium" : "text-muted-foreground",
                      )}
                    >
                      {f.options.find((o) => o.value === value)?.label ?? t("common.all")}
                    </span>
                  </>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("common.all")}</SelectItem>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}

      {params.activeFilterCount > 0 && (
        <Button variant="ghost" size="sm" onClick={params.clearFilters}>
          <X className="size-4" />
          {t("common.clearAll")}
        </Button>
      )}

      {archivable && (
        <Button
          variant={params.filters.archived === "1" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => params.setFilter("archived", params.filters.archived === "1" ? null : "1")}
        >
          <Archive className="size-4" />
          {params.filters.archived === "1" ? t("common.viewActive") : t("common.viewArchived")}
        </Button>
      )}

      {module && <SavedViewsMenu module={module} />}

      {actions && <div className="ms-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}
