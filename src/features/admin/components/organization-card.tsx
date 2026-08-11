"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { Save } from "lucide-react";
import { useT, useLocale } from "@/lib/i18n/provider";
import { dateFnsLocale } from "@/lib/date-locale";
import { formatMoney } from "@/lib/format";
import {
  CURRENCIES,
  DATE_FORMATS,
  TIMEZONES,
  type OrgProfile,
} from "@/config/org";
import { updateOrgProfile } from "../api/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Admin editor for the organization profile: currency, timezone, date format, fiscal year. */
export function OrganizationCard({ profile }: { profile: OrgProfile }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const nameId = useId();
  const [form, setForm] = useState<OrgProfile>(profile);
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const dl = dateFnsLocale(locale);
  const set = <K extends keyof OrgProfile>(key: K, value: OrgProfile[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  function save() {
    setFormError(null);
    start(async () => {
      const res = await updateOrgProfile(form);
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
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {t("admin.orgTitle")}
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
        <p className="text-muted-foreground text-xs">{t("admin.orgHint")}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={nameId} className="text-muted-foreground text-xs font-normal">
              {t("admin.orgName")}
            </Label>
            <Input
              id={nameId}
              className="h-8 text-sm"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>

          <Field label={t("admin.orgCurrency")}>
            <Select value={form.currency} onValueChange={(v) => v && set("currency", v as OrgProfile["currency"])}>
              <SelectTrigger className="h-8 w-full text-sm" aria-label={t("admin.orgCurrency")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c} · {formatMoney(1000, { currency: c })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("admin.orgTimezone")}>
            <Select value={form.timezone} onValueChange={(v) => v && set("timezone", v as OrgProfile["timezone"])}>
              <SelectTrigger className="h-8 w-full text-sm" aria-label={t("admin.orgTimezone")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("admin.orgDateFormat")}>
            <Select value={form.dateFormat} onValueChange={(v) => v && set("dateFormat", v as OrgProfile["dateFormat"])}>
              <SelectTrigger className="h-8 w-full text-sm" aria-label={t("admin.orgDateFormat")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATE_FORMATS.map((fmt) => (
                  <SelectItem key={fmt} value={fmt}>
                    {format(new Date(2026, 2, 9), fmt, { locale: dl })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("admin.orgFiscalStart")}>
            <Select
              value={String(form.fiscalYearStartMonth)}
              onValueChange={(v) => v && set("fiscalYearStartMonth", Number(v))}
            >
              <SelectTrigger className="h-8 w-full text-sm" aria-label={t("admin.orgFiscalStart")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => (
                  <SelectItem key={i} value={String(i + 1)}>
                    {format(new Date(2026, i, 1), "MMMM", { locale: dl })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label={t("admin.orgBusinessHours")}>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={23}
                inputMode="numeric"
                className="tabular h-8 w-16 text-sm"
                value={form.businessHoursStart}
                onChange={(e) => set("businessHoursStart", Number(e.target.value))}
                aria-label={t("admin.orgBusinessStart")}
              />
              <span className="text-muted-foreground text-xs">—</span>
              <Input
                type="number"
                min={1}
                max={24}
                inputMode="numeric"
                className="tabular h-8 w-16 text-sm"
                value={form.businessHoursEnd}
                onChange={(e) => set("businessHoursEnd", Number(e.target.value))}
                aria-label={t("admin.orgBusinessEnd")}
              />
            </div>
          </Field>
        </div>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="text-muted-foreground block text-xs">{label}</span>
      {children}
    </div>
  );
}
