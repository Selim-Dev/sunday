"use client";

import * as React from "react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Loader2, Plus } from "lucide-react";
import type { z } from "zod";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/lib/i18n/provider";
import { FormAlert } from "@/components/shared/form-alert";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GOAL_METRICS, GOAL_PERIODS, type GoalPeriod } from "../constants";
import { createGoalSchema } from "../schema";
import { dateFnsLocale, toAnchorParam } from "../period";
import type { GoalAttainmentDTO } from "../types";
import { useCreateGoal, useUpdateGoal } from "../hooks/use-goals";

type FormValues = z.input<typeof createGoalSchema>;

type FieldA11y = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/**
 * Label + control association with an optional required marker and inline error.
 * `children` is either a single control (id/aria are cloned onto it) or a render
 * function that receives the a11y props to forward to the real control (e.g. a
 * Select trigger inside a Controller, or the RemoteSelect trigger).
 */
function Field({
  label,
  required,
  error,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children:
    | React.ReactElement<Record<string, unknown>>
    | ((a11y: FieldA11y) => React.ReactNode);
}) {
  const id = React.useId();
  const errId = error ? `${id}-err` : undefined;
  const a11y: FieldA11y = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": errId,
  };
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className={required ? "gap-1" : undefined}>
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </Label>
      {typeof children === "function" ? children(a11y) : React.cloneElement(children, a11y)}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

export function GoalFormDialog({
  goal,
  open,
  onOpenChange,
  triggerVariant = "default",
  defaultPeriodType,
  defaultAnchor,
}: {
  /** When set, the dialog edits this goal and must be controlled via open/onOpenChange. */
  goal?: GoalAttainmentDTO;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  triggerVariant?: "default" | "outline";
  /** For a new goal, default the period picker to the currently-viewed period. */
  defaultPeriodType?: GoalPeriod;
  defaultAnchor?: Date;
}) {
  const t = useT();
  const locale = useLocale();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  const isEdit = Boolean(goal);
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [formError, setFormError] = useState<string | null>(null);

  // Parse only the calendar date — interpreting the full UTC timestamp in the
  // browser's timezone shifts the anchor into the previous period further west.
  const initialAnchor = React.useMemo(
    () => (goal ? new Date(`${goal.periodStart.slice(0, 10)}T00:00:00`) : (defaultAnchor ?? new Date())),
    [goal, defaultAnchor],
  );

  // Period pickers stay in local state; they drive the derived `periodStart`.
  const [year, setYear] = useState(initialAnchor.getFullYear());
  const [month, setMonth] = useState(initialAnchor.getMonth());
  const [quarter, setQuarter] = useState(Math.floor(initialAnchor.getMonth() / 3));

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createGoalSchema),
    defaultValues: {
      scope: goal?.scope ?? "user",
      refId: goal?.refId,
      metric: goal?.metric ?? "revenueWon",
      periodType: goal?.periodType ?? defaultPeriodType ?? "month",
      periodStart: toAnchorParam(initialAnchor),
      target: goal ? goal.target : "",
    },
  });

  const scope = useWatch({ control, name: "scope" });
  const periodType = useWatch({ control, name: "periodType" });
  const pending = create.isPending || update.isPending;
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1];

  // Keep the schema's `periodStart` in sync with the period pickers so the value
  // validates and submits correctly regardless of picker order.
  React.useEffect(() => {
    const anchorMonth = periodType === "month" ? month : periodType === "quarter" ? quarter * 3 : 0;
    setValue("periodStart", toAnchorParam(new Date(year, anchorMonth, 1)), {
      shouldValidate: false,
    });
  }, [periodType, year, month, quarter, setValue]);

  function resetAll() {
    reset();
    setYear(initialAnchor.getFullYear());
    setMonth(initialAnchor.getMonth());
    setQuarter(Math.floor(initialAnchor.getMonth() / 3));
    setFormError(null);
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    clearErrors("root");
    const anchorMonth = periodType === "month" ? month : periodType === "quarter" ? quarter * 3 : 0;
    const payload = {
      scope: values.scope ?? "user",
      refId: values.refId,
      metric: values.metric,
      periodType: values.periodType ?? "month",
      periodStart: toAnchorParam(new Date(year, anchorMonth, 1)),
      target: Number(values.target),
    };
    try {
      if (goal) await update.mutateAsync({ id: goal.id, patch: payload });
      else await create.mutateAsync(payload);
      setOpen(false);
      resetAll();
    } catch (e) {
      const message = e instanceof Error ? e.message : t("common.errorLoading");
      setFormError(message);
      setError("root.server", { message });
    }
  }

  // Single close path so the form/period-picker state is reset no matter how the
  // dialog is dismissed (Escape, overlay, or the Cancel button).
  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (!o) resetAll();
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {!isEdit && (
        <DialogTrigger render={<Button variant={triggerVariant} />}>
          <Plus className="size-4" />
          {t("goals.newGoal")}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? t("goals.editGoal") : t("goals.newGoal")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-3">
            {formError && <FormAlert tone="destructive">{formError}</FormAlert>}

            <Field label={t("goals.scopeLabel")}>
              {(a11y) => (
                <Controller
                  control={control}
                  name="scope"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">{t("goals.scopeUser")}</SelectItem>
                        <SelectItem value="team">{t("goals.scopeTeam")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>

            <Field
              label={scope === "team" ? t("goals.teamManager") : t("goals.goalFor")}
              required
              error={err("refId")}
            >
              {(a11y) => (
                <Controller
                  control={control}
                  name="refId"
                  render={({ field }) => (
                    <RemoteSelect
                      endpoint="/api/users/options"
                      value={field.value || undefined}
                      onChange={(v) => field.onChange(v ?? "")}
                      triggerId={a11y.id}
                      aria-invalid={a11y["aria-invalid"]}
                      aria-describedby={a11y["aria-describedby"]}
                    />
                  )}
                />
              )}
            </Field>

            <Field label={t("goals.metricLabel")}>
              {(a11y) => (
                <Controller
                  control={control}
                  name="metric"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GOAL_METRICS.map((m) => (
                          <SelectItem key={m} value={m}>
                            {t(`goals.metric.${m}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>

            <Field label={t("goals.periodLabel")}>
              {(a11y) => (
                <Controller
                  control={control}
                  name="periodType"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GOAL_PERIODS.map((p) => (
                          <SelectItem key={p} value={p}>
                            {t(`goals.period.${p}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={t("goals.year")}>
                {(a11y) => (
                  <Select value={String(year)} onValueChange={(v) => v && setYear(Number(v))}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {String(y)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
              {periodType === "month" && (
                <Field label={t("goals.month")}>
                  {(a11y) => (
                    <Select
                      value={String(month)}
                      onValueChange={(v) => v != null && setMonth(Number(v))}
                    >
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 12 }, (_, m) => (
                          <SelectItem key={m} value={String(m)}>
                            {format(new Date(2000, m, 1), "MMMM", { locale: dateFnsLocale(locale) })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
              )}
              {periodType === "quarter" && (
                <Field label={t("goals.quarter")}>
                  {(a11y) => (
                    <Select
                      value={String(quarter)}
                      onValueChange={(v) => v != null && setQuarter(Number(v))}
                    >
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3].map((q) => (
                          <SelectItem key={q} value={String(q)}>
                            {`Q${q + 1}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
              )}
            </div>

            <Field label={t("goals.target")} required error={err("target")}>
              <Input type="number" min={1} {...register("target")} />
            </Field>
          </div>

          <DialogFooter className="mt-4">
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
