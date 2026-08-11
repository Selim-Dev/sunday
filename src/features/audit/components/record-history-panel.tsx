"use client";

import { useId, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpFromLine,
  BadgeCheck,
  ChevronDown,
  CircleDot,
  FileX,
  GitBranch,
  LogIn,
  Paperclip,
  PencilLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCog,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { useFormat } from "@/components/providers/format-provider";
import { formatPercent } from "@/lib/format";
import type { AuditAction } from "@/lib/enums";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AUDIT_ACTION_LABEL_KEYS,
  HISTORY_FIELD_META,
  SINGLE_LINE_ACTIONS,
  STATUS_ENTITY_BY_TYPE,
  type HistoryEntityType,
} from "../constants";
import { useRecordHistory } from "../hooks/use-record-history";
import type { HistoryChange } from "../api/record-history";

const ACTION_ICONS: Record<string, typeof CircleDot> = {
  login: LogIn,
  create: Sparkles,
  update: PencilLine,
  statusChange: GitBranch,
  stageChange: GitBranch,
  assignmentChange: UserCog,
  conversion: ArrowRightLeft,
  approvalDecision: BadgeCheck,
  fileUpload: Paperclip,
  fileDelete: FileX,
  import: ArrowDownToLine,
  export: ArrowUpFromLine,
  userCreate: UserPlus,
  roleChange: ShieldCheck,
  delete: Trash2,
};

function ValueChip({
  entityType,
  field,
  side,
  value,
  resolvedUsers,
}: {
  entityType: HistoryEntityType;
  field: string;
  side: "before" | "after";
  value: unknown;
  resolvedUsers: Record<string, string>;
}) {
  const t = useT();
  const fmt = useFormat();

  if (value == null || value === "") {
    return (
      <span className="bg-muted-foreground/10 text-muted-foreground/60 rounded-sm px-1.5 py-px text-[11px]">
        —
      </span>
    );
  }

  const kind = HISTORY_FIELD_META[field]?.kind ?? "text";

  if (kind === "status") {
    const statusEntity =
      field === "stage" ? "opportunity" : field === "priority" ? "priority" : STATUS_ENTITY_BY_TYPE[entityType];
    return (
      <StatusBadge
        entity={statusEntity}
        value={String(value)}
        className={side === "before" ? "opacity-60" : undefined}
      />
    );
  }

  if (kind === "enum") {
    return (
      <span className="bg-muted-foreground/12 text-muted-foreground rounded-sm px-1.5 py-px text-[11px]">
        {humanize(String(value))}
      </span>
    );
  }

  const text =
    kind === "money"
      ? fmt.money(Number(value))
      : kind === "date"
        ? fmt.date(String(value))
        : kind === "percent"
          ? formatPercent(Number(value))
          : kind === "boolean"
            ? t(value ? "common.yes" : "common.no")
            : kind === "user"
              ? (resolvedUsers[String(value)] ?? t("audit.unknownUser"))
              : String(value);

  return (
    <span
      title={String(value)}
      className={cn(
        "tabular max-w-40 truncate rounded-sm px-1.5 py-px font-mono text-[11px]",
        side === "before"
          ? "bg-destructive/12 text-destructive line-through"
          : "bg-success/12 text-success",
      )}
    >
      {text}
    </span>
  );
}

function DiffRow({
  entityType,
  change,
  resolvedUsers,
}: {
  entityType: HistoryEntityType;
  change: HistoryChange;
  resolvedUsers: Record<string, string>;
}) {
  const t = useT();
  const meta = HISTORY_FIELD_META[change.field];
  return (
    <li className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground text-[11px]">
        {meta ? t(meta.labelKey) : humanize(change.field)}
      </span>
      <ValueChip
        entityType={entityType}
        field={change.field}
        side="before"
        value={change.before}
        resolvedUsers={resolvedUsers}
      />
      <ArrowRight className="text-muted-foreground/60 size-3 shrink-0 rtl:rotate-180" aria-hidden="true" />
      <ValueChip
        entityType={entityType}
        field={change.field}
        side="after"
        value={change.after}
        resolvedUsers={resolvedUsers}
      />
    </li>
  );
}

export function RecordHistoryPanel({
  entityType,
  recordId,
}: {
  entityType: HistoryEntityType;
  recordId: string;
}) {
  const t = useT();
  const fmt = useFormat();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const q = useRecordHistory(entityType, recordId, open);
  const rows = q.data?.pages.flatMap((p) => p.rows) ?? [];
  const resolvedUsers: Record<string, string> = Object.assign(
    {},
    ...(q.data?.pages.map((p) => p.resolvedUsers) ?? []),
  );

  return (
    <Card>
      <CardContent className="pt-5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="focus-visible:ring-3 focus-visible:ring-ring/50 flex w-full items-center justify-between rounded-md outline-none"
        >
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {t("audit.history")}
          </span>
          <ChevronDown
            className={cn(
              "text-muted-foreground size-4 transition-transform duration-150",
              open && "rotate-180",
            )}
          />
        </button>
        {open && (
          <div id={panelId} className="mt-4">
            {q.isLoading ? (
              <div aria-busy="true" aria-label={t("common.loading")} className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))}
              </div>
            ) : q.isError ? (
              <div className="flex flex-col items-center gap-2 py-4 text-center">
                <p className="text-muted-foreground text-sm">{t("common.errorLoading")}</p>
                <Button variant="outline" size="sm" onClick={() => q.refetch()}>
                  {t("common.retry")}
                </Button>
              </div>
            ) : rows.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                {t("audit.emptyHistory")}
              </p>
            ) : (
              <>
                <ol className="relative space-y-4">
                  {rows.map((e) => {
                    const Icon = ACTION_ICONS[e.action] ?? CircleDot;
                    const singleLine =
                      SINGLE_LINE_ACTIONS.has(e.action as AuditAction) || e.changes.length === 0;
                    return (
                      <li
                        key={e.id}
                        className="border-line-strong relative ms-[7px] border-s ps-5 pb-1 last:border-transparent"
                      >
                        <span className="bg-surface-raised border-line-strong absolute -start-[9px] top-0.5 flex size-4 items-center justify-center rounded-full border">
                          <Icon className="text-muted-foreground size-2.5" />
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <p className="text-sm">
                            <span className="font-medium">{e.userName ?? t("common.none")}</span>{" "}
                            <span className="text-muted-foreground">
                              {t(AUDIT_ACTION_LABEL_KEYS[e.action as AuditAction] ?? "audit.actions.update")}
                            </span>
                          </p>
                          {!singleLine && (
                            <ul className="mt-1 flex flex-col gap-1">
                              {e.changes.map((c) => (
                                <DiffRow
                                  key={c.field}
                                  entityType={entityType}
                                  change={c}
                                  resolvedUsers={resolvedUsers}
                                />
                              ))}
                            </ul>
                          )}
                          <span
                            className="text-muted-foreground font-mono text-[11px]"
                            title={fmt.dateTime(e.createdAt)}
                          >
                            {fmt.relative(e.createdAt)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {q.hasNextPage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={q.isFetchingNextPage}
                    onClick={() => q.fetchNextPage()}
                  >
                    {q.isFetchingNextPage ? t("common.loading") : t("audit.showMore")}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
