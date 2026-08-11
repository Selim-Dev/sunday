"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Pencil, Trash2, Zap } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { EmptyState } from "@/components/shared/empty-state";
import { deleteAutomation, toggleAutomation } from "@/features/automations/api/actions";
import type { AutomationRuleDTO } from "@/features/automations/api/queries";
import { RuleForm } from "@/features/automations/components/rule-form";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function RuleRow({ rule, onEdit }: { rule: AutomationRuleDTO; onEdit: () => void }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const action = rule.actions[0];
  const conditionCount = rule.conditions.length;

  return (
    <Card className="transition-shadow duration-150 hover:shadow-md">
      <CardContent className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Zap className="text-accent size-4 shrink-0" aria-hidden />
            <span className="truncate font-medium">{rule.name}</span>
          </div>
          <p className="text-muted-foreground mt-0.5 inline-flex flex-wrap items-center gap-1 text-xs">
            <span>{t(`automations.moduleLabel.${rule.module}`)}</span> ·{" "}
            {t(`automations.eventLabel.${rule.event}`)}
            {action ? (
              <>
                <ArrowRight className="size-3 shrink-0 rtl:rotate-180" aria-hidden />
                {action.type ? t(`automations.actionLabel.${action.type}`) : ""}
              </>
            ) : null}
            {conditionCount > 0 && (
              <Badge variant="outline" className="ms-1 text-[10px]">
                {t("automations.conditionsCount").replace("{count}", String(conditionCount))}
              </Badge>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {!rule.isActive && (
            <Badge variant="outline" className="text-xs">
              {t("automations.off")}
            </Badge>
          )}
          <Switch
            checked={rule.isActive}
            disabled={pending}
            aria-label={t("automations.toggleAria")
              .replace("{name}", rule.name)
              .replace("{state}", rule.isActive ? t("admin.on") : t("admin.off"))}
            onCheckedChange={(v) =>
              start(async () => {
                const next = Boolean(v);
                const res = await toggleAutomation({ id: rule.id, isActive: next });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(next ? t("automations.enabled") : t("automations.disabled"));
                router.refresh();
              })
            }
          />
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={pending}
            aria-label={t("automations.editRule")}
            className="text-muted-foreground hover:text-foreground"
            onClick={onEdit}
          >
            <Pencil className="size-4" aria-hidden />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={pending}
                  aria-label={t("automations.deleteRule")}
                  className="text-muted-foreground hover:text-destructive"
                />
              }
            >
              <Trash2 className="size-4" aria-hidden />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("automations.deleteRule")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("automations.deleteConfirm").replace("{name}", rule.name)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const res = await deleteAutomation({ id: rule.id });
                      if (!res.ok) {
                        toast.error(res.error);
                        return;
                      }
                      toast.success(t("automations.deleted"));
                      router.refresh();
                    })
                  }
                >
                  {t("common.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminAutomations({ rules }: { rules: AutomationRuleDTO[] }) {
  const t = useT();
  const [editing, setEditing] = useState<AutomationRuleDTO | null>(null);

  return (
    <div className="grid gap-4 p-6 lg:grid-cols-2">
      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">{t("automations.hint")}</p>
        {rules.length === 0 ? (
          <EmptyState title={t("automations.none")} className="rounded-md border border-border bg-card py-12" />
        ) : (
          rules.map((r) => <RuleRow key={r.id} rule={r} onEdit={() => setEditing(r)} />)
        )}
      </div>

      <RuleForm
        key={editing?.id ?? "new"}
        initial={editing ?? undefined}
        onDone={() => setEditing(null)}
      />
    </div>
  );
}
