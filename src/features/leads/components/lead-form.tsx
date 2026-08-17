"use client";

import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { LEAD_SOURCES, LEAD_STATUSES, PRIORITIES } from "@/lib/enums";
import { ActionFailure } from "@/lib/errors";
import { createLeadSchema } from "../schema";
import type { LeadDTO } from "../types";
import { useCreateLead, useUpdateLead } from "../hooks/use-lead-mutations";
import { changeLeadStatus } from "../api/actions";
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
import { RemoteSelect } from "@/components/shared/remote-select";

type FormValues = z.input<typeof createLeadSchema>;

type FieldControlProps = {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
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
  children:
    | React.ReactElement<FieldControlProps>
    | ((props: FieldControlProps) => React.ReactNode);
}) {
  const id = React.useId();
  const errId = error ? `${id}-err` : undefined;
  const controlProps: FieldControlProps = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": errId,
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {typeof children === "function"
        ? children(controlProps)
        : React.cloneElement(children, controlProps)}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <h3 className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
          {title}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      </CardContent>
    </Card>
  );
}

export function LeadForm({ lead }: { lead?: LeadDTO }) {
  const t = useT();
  const router = useRouter();
  const create = useCreateLead();
  const update = useUpdateLead();
  const isEdit = Boolean(lead);

  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      name: lead?.name ?? "",
      companyName: lead?.companyName ?? "",
      contactPerson: lead?.contactPerson ?? "",
      email: lead?.email ?? "",
      mobile: lead?.mobile ?? "",
      status: lead?.status ?? "new",
      source: lead?.source ?? "website",
      sourceOther: lead?.sourceOther ?? "",
      assignedById: lead?.assignedById,
      priority: lead?.priority,
      estimatedValue: lead?.estimatedValue ?? "",
      city: lead?.city ?? "",
      industry: lead?.industry ?? "",
      nextFollowUpAt: lead?.nextFollowUpAt ? lead.nextFollowUpAt.slice(0, 10) : "",
      qualificationNotes: lead?.qualificationNotes ?? "",
    },
  });

  const pending = create.isPending || update.isPending;
  // Reveals the free-text detail field; "other" carries no meaning on its own.
  const sourceIsOther = useWatch({ control, name: "source" }) === "other";
  // "Assigned" begs the question of by whom — capture it alongside the status.
  const statusIsAssigned = useWatch({ control, name: "status" }) === "assigned";

  async function onSubmit(values: FormValues) {
    setFormError(null);
    try {
      if (isEdit && lead) {
        // Status is intentionally not part of updateLead's patch — it must go through
        // changeLeadStatus, which enforces the conversion approval gate and fires the
        // status-change audit/timeline/automations. Persist the other fields, then
        // apply a status change separately when it actually changed.
        const { status, ...rest } = values;
        await update.mutateAsync({ id: lead.id, patch: rest as never });
        if (status && status !== lead.status) {
          const res = await changeLeadStatus({ id: lead.id, status });
          if (!res.ok) throw new ActionFailure(res.error, res.fieldErrors);
        }
        router.push(`/leads/${lead.id}`);
      } else {
        const res = await create.mutateAsync(values as never);
        router.push(`/leads/${res.id}`);
      }
    } catch (e) {
      const err = e as { message?: string; fieldErrors?: Record<string, string[]> };
      if (err.fieldErrors) {
        for (const [field, messages] of Object.entries(err.fieldErrors)) {
          setError(field as keyof FormValues, { message: messages[0] });
        }
      }
      setFormError(err.message ?? t("common.errorLoading"));
    }
  }

  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-4">
      {formError && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-3.5 py-2.5 text-sm font-medium"
        >
          {formError}
        </div>
      )}
      <Section title={t("nav.leads")}>
        <Field label={t("common.name")} error={err("name")}>
          <Input {...register("name")} />
        </Field>
        <Field label={t("common.company")} error={err("companyName")}>
          <Input {...register("companyName")} />
        </Field>
        <Field label={t("common.source")} error={err("source")}>
          {(cp) => (
            <Controller
              control={control}
              name="source"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    // Drop any detail typed under a previous "other" selection so a
                    // stale value can't be submitted with a concrete source.
                    if (v !== "other") setValue("sourceOther", "");
                  }}
                >
                  <SelectTrigger className="w-full" {...cp}>
                    <SelectValue>{(v: string) => humanize(v)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_SOURCES.map((s) => (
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
        <Field label={t("common.status")} error={err("status")}>
          {(cp) => (
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    // Forget who assigned it once the lead is no longer "assigned".
                    if (v !== "assigned") setValue("assignedById", undefined);
                  }}
                >
                  <SelectTrigger className="w-full" {...cp}>
                    <SelectValue>{(v: string) => t(`status.lead.${v}`)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`status.lead.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
        {sourceIsOther && (
          <Field
            label={t("leads.sourceOther")}
            error={err("sourceOther")}
            className="sm:col-span-2"
          >
            <Input
              {...register("sourceOther")}
              placeholder={t("leads.sourceOtherPlaceholder")}
              autoFocus
            />
          </Field>
        )}
        {statusIsAssigned && (
          <Field
            label={t("leads.assignedBy")}
            error={err("assignedById")}
            className="sm:col-span-2"
          >
            {(cp) => (
              <Controller
                control={control}
                name="assignedById"
                render={({ field }) => (
                  <RemoteSelect
                    endpoint="/api/users/options"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("leads.assignedByPlaceholder")}
                    triggerId={cp.id}
                    aria-invalid={cp["aria-invalid"]}
                    aria-describedby={cp["aria-describedby"]}
                  />
                )}
              />
            )}
          </Field>
        )}
      </Section>

      <Section title={t("common.contact")}>
        <Field label={t("common.contact")} error={err("contactPerson")}>
          <Input {...register("contactPerson")} />
        </Field>
        <Field label={t("auth.email")} error={err("email")}>
          <Input type="email" {...register("email")} />
        </Field>
        <Field label={t("common.mobile")} error={err("mobile")}>
          <Input {...register("mobile")} />
        </Field>
        <Field label={t("common.city")} error={err("city")}>
          <Input {...register("city")} />
        </Field>
      </Section>

      <Section title={t("status.lead.qualified")}>
        <Field label={t("common.priority")} error={err("priority")}>
          {(cp) => (
            <Controller
              control={control}
              name="priority"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full" {...cp}>
                    <SelectValue placeholder={t("common.none")}>
                      {(v: string) => (v ? t(`status.priority.${v}`) : t("common.none"))}
                    </SelectValue>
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
          <Input type="number" min={0} {...register("estimatedValue")} />
        </Field>
        <Field label={t("common.followUp")} error={err("nextFollowUpAt")}>
          <Input type="date" {...register("nextFollowUpAt")} />
        </Field>
        <Field label={t("common.industry")} error={err("industry")}>
          <Input {...register("industry")} />
        </Field>
        <Field
          label={t("leads.description")}
          error={err("qualificationNotes")}
          className="sm:col-span-2"
        >
          <Textarea rows={3} {...register("qualificationNotes")} />
        </Field>
      </Section>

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
