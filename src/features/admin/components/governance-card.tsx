"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { updateApprovalRules } from "../api/actions";
import type { UpdateApprovalRulesInput } from "../schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

/** Admin editor for the deal-governance approval rules (win/loss + lead conversion). */
export function GovernanceCard({ rules }: { rules: UpdateApprovalRulesInput }) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const [pending, start] = useTransition();
  const winLossId = useId();
  const thresholdId = useId();
  const leadId = useId();
  const [winLossEnabled, setWinLossEnabled] = useState(rules.winLoss.enabled);
  const [threshold, setThreshold] = useState(String(rules.winLoss.threshold));
  const [leadEnabled, setLeadEnabled] = useState(rules.leadConversion.enabled);
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const thresholdValue = Math.max(0, Number(threshold) || 0);

  function save() {
    setFormError(null);
    start(async () => {
      const res = await updateApprovalRules({
        winLoss: { enabled: winLossEnabled, threshold: thresholdValue },
        leadConversion: { enabled: leadEnabled },
      });
      if (!res.ok) {
        setFormError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(t("common.saved"));
      setDirty(false);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {t("admin.governanceTitle")}
          </span>
          <div className="flex items-center gap-2">
            {dirty && (
              <span className="text-amber-ink text-[11px] font-medium" role="status">
                {t("admin.unsavedChanges")}
              </span>
            )}
            <Button size="sm" variant="outline" onClick={save} disabled={!dirty || pending}>
              <Save className="size-4" />
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>
        {formError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-xs"
          >
            {formError}
          </p>
        )}
        <p className="text-muted-foreground text-xs">{t("admin.governanceHint")}</p>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Switch
              id={winLossId}
              checked={winLossEnabled}
              onCheckedChange={(v) => {
                setWinLossEnabled(v);
                setDirty(true);
              }}
            />
            <Label htmlFor={winLossId}>{t("admin.winLossRule")}</Label>
          </div>
          <div className="space-y-1.5 ps-6">
            <Label htmlFor={thresholdId} className="text-muted-foreground text-xs font-normal">
              {t("admin.winLossThreshold")}
            </Label>
            <Input
              id={thresholdId}
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              className="tabular h-8 w-40 text-sm"
              value={threshold}
              disabled={!winLossEnabled}
              aria-describedby={`${thresholdId}-hint`}
              onChange={(e) => {
                setThreshold(e.target.value);
                setDirty(true);
              }}
            />
            <p className="text-muted-foreground tabular text-xs" aria-live="polite">
              {fmt.money(thresholdValue)}
            </p>
            <p id={`${thresholdId}-hint`} className="text-muted-foreground text-xs">
              {t("admin.winLossThresholdHint")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id={leadId}
              checked={leadEnabled}
              onCheckedChange={(v) => {
                setLeadEnabled(v);
                setDirty(true);
              }}
            />
            <Label htmlFor={leadId}>{t("admin.leadConversionRule")}</Label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
