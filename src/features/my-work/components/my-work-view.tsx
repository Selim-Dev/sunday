"use client";

import { useId, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { scopeFor } from "@/lib/rbac";
import { useSessionUser } from "@/components/providers/session-provider";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AGENDA_KINDS, BAND_KEYS, type AgendaKind, type AgendaScope } from "../constants";
import { myWorkKeys, useMyWork } from "../hooks/use-my-work";
import { BandSection } from "./band-section";

const MY_WORK_KINDS = AGENDA_KINDS.slice(0, 3);

const KIND_LABEL_KEY: Record<string, string> = {
  task: "myWork.kindTask",
  followUp: "myWork.kindFollowUp",
  approval: "myWork.kindApproval",
};

export function MyWorkView() {
  const t = useT();
  const params = useTableParams();
  const user = useSessionUser();
  const switchId = useId();

  // scopeFor returns undefined when the user has no task permission at all, so a
  // bare `!== "own"` would show a Me/Team toggle that does nothing. Require an
  // actual team-spanning scope.
  const taskScope = scopeFor(user.permissions, "task");
  const canTeam = taskScope === "team" || taskScope === "all";
  const scope: AgendaScope = canTeam && params.filters.scope === "team" ? "team" : "me";
  const includeDone = params.filters.done === "1";
  const done = includeDone ? "1" : "0";

  // Kind filter is client-side only (≤600 items in cache); null = all kinds.
  const selectedKinds = useMemo(() => {
    const csv = params.filters.kinds;
    if (!csv) return null;
    const picked = MY_WORK_KINDS.filter((k) => csv.split(",").includes(k));
    return picked.length && picked.length < MY_WORK_KINDS.length
      ? new Set<AgendaKind>(picked)
      : null;
  }, [params.filters.kinds]);

  const listKey = myWorkKeys.list({ scope, done });
  const { data, isLoading, isError, refetch } = useMyWork({ scope, done });

  const bands = useMemo(() => {
    if (!data) return [];
    return BAND_KEYS.map((band) => ({
      band,
      items: (data.bands[band] ?? []).filter((i) => !selectedKinds || selectedKinds.has(i.kind)),
    })).filter((b) => b.items.length > 0);
  }, [data, selectedKinds]);

  const total = bands.reduce((sum, b) => sum + b.items.length, 0);

  function toggleKind(kind: AgendaKind) {
    const current = selectedKinds
      ? MY_WORK_KINDS.filter((k) => selectedKinds.has(k))
      : [...MY_WORK_KINDS];
    const next = current.includes(kind)
      ? current.filter((k) => k !== kind)
      : [...current, kind];
    if (next.length === 0 || next.length === MY_WORK_KINDS.length) {
      params.setFilter("kinds", null);
    } else {
      params.setFilter("kinds", MY_WORK_KINDS.filter((k) => next.includes(k)).join(","));
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4 p-6" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="shimmer h-6 w-40 rounded-md" />
            {[0, 1, 2].map((j) => (
              <Skeleton key={j} className="shimmer h-12 rounded-md" />
            ))}
          </div>
        ))}
        <span className="sr-only">{t("common.loading")}</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        title={t("common.errorTitle")}
        description={t("common.errorLoading")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {canTeam && (
          <Tabs
            value={scope}
            onValueChange={(v) => params.setFilter("scope", v === "team" ? "team" : null)}
          >
            <TabsList>
              <TabsTrigger value="me">{t("myWork.scopeMe")}</TabsTrigger>
              <TabsTrigger value="team">{t("myWork.scopeTeam")}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <div className="flex items-center gap-2">
          <Switch
            id={switchId}
            checked={includeDone}
            onCheckedChange={(v) => params.setFilter("done", v ? "1" : null)}
          />
          <Label htmlFor={switchId} className="font-normal">
            {t("myWork.showDone")}
          </Label>
        </div>
        <div className="flex items-center gap-1.5">
          {MY_WORK_KINDS.map((kind) => {
            const selected = !selectedKinds || selectedKinds.has(kind);
            return (
              <Button
                key={kind}
                size="xs"
                variant="outline"
                aria-pressed={selected}
                onClick={() => toggleKind(kind)}
                className={cn(selected && "bg-selected text-amber-ink border-accent/50")}
              >
                {t(KIND_LABEL_KEY[kind])}
              </Button>
            );
          })}
        </div>
      </div>

      {total === 0 ? (
        <EmptyState title={t("myWork.emptyTitle")} description={t("myWork.emptyDescription")} />
      ) : (
        bands.map(({ band, items }) => (
          <BandSection
            key={band}
            band={band}
            items={items}
            listKey={listKey}
            includeDone={includeDone}
          />
        ))
      )}
    </div>
  );
}
