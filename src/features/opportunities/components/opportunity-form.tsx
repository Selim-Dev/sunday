"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { useFormat } from "@/components/providers/format-provider";
import { OPPORTUNITY_SOURCES, OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";
import { gateFromError } from "@/features/approvals/gate";
import { FormAlert } from "@/components/shared/form-alert";
import { createOpportunitySchema } from "../schema";
import type { OpportunityDTO } from "../types";
import { useCreateOpportunity, useUpdateOpportunity } from "../hooks/use-opportunities";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

type FormValues = z.input<typeof createOpportunitySchema>;

type FieldA11y = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  /**
   * A single control element (id/aria are cloned onto it) OR a render function
   * that receives the a11y props so they can be forwarded to the real control
   * (e.g. a Select trigger inside a Controller).
   */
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
      <Label htmlFor={id}>{label}</Label>
      {typeof children === "function"
        ? children(a11y)
        : React.cloneElement(children, a11y)}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

export function OpportunityForm({ opportunity }: { opportunity?: OpportunityDTO }) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const create = useCreateOpportunity();
  const update = useUpdateOpportunity();
  const isEdit = Boolean(opportunity);

  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createOpportunitySchema),
    defaultValues: {
      name: opportunity?.name ?? "",
      accountId: opportunity?.accountId,
      stage: opportunity?.stage ?? "newOpportunity",
      estimatedValue: opportunity?.estimatedValue ?? "",
      expectedCloseDate: opportunity?.expectedCloseDate ? opportunity.expectedCloseDate.slice(0, 10) : "",
      relatedContactId: opportunity?.relatedContactId,
      probability: opportunity?.probability ?? "",
      source: opportunity?.source as never,
      priority: opportunity?.priority,
      description: opportunity?.description ?? "",
      nextStep: opportunity?.nextStep ?? "",
    },
  });

  const pending = create.isPending || update.isPending;
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  async function onSubmit(values: FormValues) {
    setFormError(null);
    clearErrors("root");
    try {
      const res =
        isEdit && opportunity
          ? await update.mutateAsync({ id: opportunity.id, patch: values as never })
          : await create.mutateAsync(values as never);
      router.push(`/opportunities/${res.id}`);
    } catch (e) {
      // A gate block gets the localized governance copy; other failures mirror
      // the server `error` string as a form-level alert banner.
      const gate = gateFromError(e);
      const message = gate
        ? `${t("approvals.gateTitle")} — ${
            gate.rule === "winLoss"
              ? t("approvals.gateWinLossBody").replace(
                  "{threshold}",
                  fmt.money(gate.threshold ?? 0),
                )
              : t("approvals.gateLeadBody")
          }`
        : e instanceof Error
          ? e.message
          : t("common.errorLoading");
      setFormError(message);
      setError("root.server", { message });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-4">
      {formError && <FormAlert tone="destructive">{formError}</FormAlert>}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label={t("common.name")} error={err("name")} className="sm:col-span-2">
            <Input {...register("name")} />
          </Field>
          <Field label={t("common.account")} error={err("accountId")}>
            {() => (
              <Controller
                control={control}
                name="accountId"
                render={({ field }) => (
                  <RemoteSelect
                    endpoint="/api/accounts/options"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("common.account")}
                  />
                )}
              />
            )}
          </Field>
          <Field label={t("common.contact")} error={err("relatedContactId")}>
            {() => (
              <Controller
                control={control}
                name="relatedContactId"
                render={({ field }) => (
                  <RemoteSelect
                    endpoint="/api/contacts/options"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("common.none")}
                    allowNone
                  />
                )}
              />
            )}
          </Field>
          <Field label={t("common.stage")} error={err("stage")}>
            {(a11y) => (
              <Controller
                control={control}
                name="stage"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OPPORTUNITY_STAGES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`status.opportunity.${s}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("common.priority")} error={err("priority")}>
            {(a11y) => (
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue placeholder={t("common.none")} />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {t(`status.priority.${p}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("common.value")} error={err("estimatedValue")}>
            <Input type="number" min={0} className="tabular" {...register("estimatedValue")} />
          </Field>
          <Field label={t("common.probability")} error={err("probability")}>
            <Input type="number" min={0} max={100} className="tabular" {...register("probability")} />
          </Field>
          <Field label={t("common.expectedCloseDate")} error={err("expectedCloseDate")}>
            <Input type="date" className="tabular" {...register("expectedCloseDate")} />
          </Field>
          <Field label={t("common.source")} error={err("source")}>
            {(a11y) => (
              <Controller
                control={control}
                name="source"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue placeholder={t("common.none")} />
                    </SelectTrigger>
                    <SelectContent>
                      {OPPORTUNITY_SOURCES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {humanize(s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("common.nextStep")} error={err("nextStep")}>
            <Input {...register("nextStep")} />
          </Field>
          <Field label={t("common.description")} error={err("description")} className="sm:col-span-2">
            <Textarea rows={3} {...register("description")} />
          </Field>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("common.saving") : t("common.save")}
        </Button>
      </div>
    </form>
  );
}
