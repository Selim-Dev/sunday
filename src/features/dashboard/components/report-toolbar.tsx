"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { CalendarRange, Download } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { useLocale } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { dateFnsLocale } from "@/features/goals/period";
import { type ReportWindowInput } from "../report-period";
import { useReportStrings } from "./dashboard-i18n";

const PRESETS = ["month", "quarter", "year", "all"] as const;

/**
 * Period control for /reports. The URL is the source of truth — every change is
 * a router.replace, so windows are shareable and the RSC page re-streams under
 * its Suspense boundary while this toolbar stays interactive.
 */
export function ReportToolbar({
  window: win,
  canExport,
}: {
  window: ReportWindowInput;
  canExport: boolean;
}) {
  const rs = useReportStrings();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const dfLocale = dateFnsLocale(locale);

  const [open, setOpen] = React.useState(false);
  const [range, setRange] = React.useState<DateRange | undefined>(
    win.period === "custom"
      ? { from: new Date(`${win.from}T00:00:00`), to: new Date(`${win.to}T00:00:00`) }
      : undefined,
  );

  const presetLabels: Record<(typeof PRESETS)[number], string> = {
    month: rs.periodMonth,
    quarter: rs.periodQuarter,
    year: rs.periodYear,
    all: rs.periodAll,
  };

  const navigate = (params: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(params)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    router.replace(`/reports?${next.toString()}`, { scroll: false });
  };

  const applyCustom = () => {
    if (!range?.from) return;
    const from = format(range.from, "yyyy-MM-dd");
    const to = format(range.to ?? range.from, "yyyy-MM-dd");
    setOpen(false);
    navigate({ period: "custom", from, to });
  };

  const customActive = win.period === "custom";
  const customLabel = customActive
    ? `${format(new Date(`${win.from}T00:00:00`), "d MMM", { locale: dfLocale })} – ${format(
        new Date(`${win.to}T00:00:00`),
        "d MMM yyyy",
        { locale: dfLocale },
      )}`
    : rs.customRange;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* "custom" matches no trigger → the segmented control shows no selection
          while a custom range is active, but stays controlled. */}
      <Tabs
        value={customActive ? "custom" : win.period}
        onValueChange={(v) => {
          if (v && v !== "custom") navigate({ period: String(v), from: null, to: null });
        }}
      >
        <TabsList>
          {PRESETS.map((p) => (
            <TabsTrigger key={p} value={p}>
              {presetLabels[p]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className={cn(customActive && "border-accent/50 text-amber-ink bg-selected")}
            />
          }
        >
          <CalendarRange aria-hidden="true" className="size-3.5" data-icon="inline-start" />
          <span className="tabular">{customLabel}</span>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="range"
            numberOfMonths={2}
            selected={range}
            onSelect={setRange}
            locale={dfLocale}
            defaultMonth={range?.from}
            disabled={{ after: new Date() }}
          />
          <div className="border-border flex justify-end gap-2 border-t p-2">
            <Button variant="default" size="sm" onClick={applyCustom} disabled={!range?.from}>
              {rs.apply}
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {canExport && (
        <Button variant="outline" size="sm" render={<Link href="/export" />}>
          <Download aria-hidden="true" className="size-3.5" data-icon="inline-start" />
          {rs.exportLabel}
        </Button>
      )}
    </div>
  );
}
