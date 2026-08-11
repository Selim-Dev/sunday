"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useReportStrings } from "./dashboard-i18n";

const TAB_KEYS = ["overview", "pipeline", "leads", "team"] as const;
type TabKey = (typeof TAB_KEYS)[number];

/**
 * Report section tabs. All sections arrive fully server-rendered as props, so
 * switching is instant; the active tab syncs to ?tab= via history.replaceState
 * (shareable URLs, zero server round-trips, period params preserved).
 */
export function ReportTabs({
  overview,
  pipeline,
  leads,
  team,
}: {
  overview: React.ReactNode;
  pipeline: React.ReactNode;
  leads: React.ReactNode;
  /** Omitted (null) for "own"-scope users — the tab disappears entirely. */
  team: React.ReactNode | null;
}) {
  const rs = useReportStrings();
  const searchParams = useSearchParams();
  const initial = searchParams.get("tab");
  const [tab, setTab] = React.useState<TabKey>(
    TAB_KEYS.includes(initial as TabKey) && !(initial === "team" && team === null)
      ? (initial as TabKey)
      : "overview",
  );

  const onChange = (v: unknown) => {
    const next = v as TabKey;
    setTab(next);
    const url = new URL(globalThis.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    globalThis.history.replaceState(null, "", url.toString());
  };

  const labels: Record<TabKey, string> = {
    overview: rs.tabOverview,
    pipeline: rs.tabPipeline,
    leads: rs.tabLeads,
    team: rs.tabTeam,
  };

  const keys = TAB_KEYS.filter((k) => k !== "team" || team !== null);

  return (
    <Tabs value={tab} onValueChange={onChange} className="gap-4">
      <TabsList>
        {keys.map((k) => (
          <TabsTrigger key={k} value={k}>
            {labels[k]}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview">{overview}</TabsContent>
      <TabsContent value="pipeline">{pipeline}</TabsContent>
      <TabsContent value="leads">{leads}</TabsContent>
      {team !== null && <TabsContent value="team">{team}</TabsContent>}
    </Tabs>
  );
}
