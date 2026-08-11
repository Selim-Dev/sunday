"use client";

import * as React from "react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { APPROVAL_TYPES } from "@/lib/enums";
import { createApprovalSchema } from "../schema";
import { RemoteSelect } from "@/components/shared/remote-select";
import { FormAlert } from "@/components/shared/form-alert";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateApproval } from "../hooks/use-approvals";

type FormValues = z.input<typeof createApprovalSchema>;

type FieldA11y = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/**
 * Accessible field wrapper: links a Label to its control and renders the error.
 * Pass a single control element (a11y is cloned onto it) or a render function
 * that forwards the a11y props to the real control (e.g. a Select trigger).
 */
function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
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
    <div className="space-y-1.5">
      <Label htmlFor={id} className="gap-1">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </Label>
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

export function CreateApprovalDialog() {
  const t = useT();
  const create = useCreateApproval();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createApprovalSchema),
    defaultValues: {
      type: "leadConversion",
      relatedType: "Lead",
      relatedId: "",
      approverId: "",
      amount: "",
      requestComment: "",
    },
  });

  const type = watch("type");
  const relatedType = watch("relatedType");
  const endpoint = relatedType === "Lead" ? "/api/leads/options" : "/api/opportunities/options";
  const showAmount = type === "discountRequest" || type === "opportunityWonLost";
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  function close() {
    setOpen(false);
    reset();
    setFormError(null);
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const wantsAmount =
      values.type === "discountRequest" || values.type === "opportunityWonLost";
    // `values` is the zod-parsed output: amount is already number | undefined
    // (the schema maps a blank input to undefined), so an explicit 0 is preserved.
    try {
      await create.mutateAsync({
        type: values.type,
        relatedType: values.relatedType,
        relatedId: values.relatedId,
        approverId: values.approverId,
        amount: wantsAmount ? (values.amount as number | undefined) : undefined,
        requestComment: values.requestComment || undefined,
      });
      close();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : t("common.errorLoading"));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          reset();
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        {t("approvals.requestApproval")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{t("approvals.requestApproval")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          {formError && <FormAlert>{formError}</FormAlert>}
          <Field label={t("approvals.type")}>
            {(a11y) => (
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {APPROVAL_TYPES.map((a) => (
                        <SelectItem key={a} value={a}>
                          {t(`approvals.typeLabel.${a}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("approvals.recordType")}>
            {(a11y) => (
              <Controller
                control={control}
                name="relatedType"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      if (v) {
                        field.onChange(v);
                        setValue("relatedId", "", { shouldValidate: false });
                      }
                    }}
                  >
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lead">{t("nav.leads")}</SelectItem>
                      <SelectItem value="Opportunity">{t("nav.opportunities")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("approvals.record")} error={err("relatedId")} required>
            {(a11y) => (
              <Controller
                control={control}
                name="relatedId"
                render={({ field }) => (
                  <RemoteSelect
                    key={endpoint}
                    endpoint={endpoint}
                    value={field.value || undefined}
                    onChange={(v) => field.onChange(v ?? "")}
                    placeholder={t("approvals.selectRecord")}
                    triggerId={a11y.id}
                    aria-invalid={a11y["aria-invalid"]}
                    aria-describedby={a11y["aria-describedby"]}
                  />
                )}
              />
            )}
          </Field>
          <Field label={t("approvals.approver")} error={err("approverId")} required>
            {(a11y) => (
              <Controller
                control={control}
                name="approverId"
                render={({ field }) => (
                  <RemoteSelect
                    endpoint="/api/users/options"
                    value={field.value || undefined}
                    onChange={(v) => field.onChange(v ?? "")}
                    placeholder={t("approvals.selectApprover")}
                    triggerId={a11y.id}
                    aria-invalid={a11y["aria-invalid"]}
                    aria-describedby={a11y["aria-describedby"]}
                  />
                )}
              />
            )}
          </Field>
          {showAmount && (
            <Field
              label={t("common.value")}
              error={err("amount")}
              required={type === "opportunityWonLost"}
            >
              <Input type="number" min={0} className="tabular" {...register("amount")} />
            </Field>
          )}
          <Field label={t("approvals.comment")}>
            <Textarea rows={2} {...register("requestComment")} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Loader2 className="size-4 animate-spin" />}
              {create.isPending ? t("common.saving") : t("common.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
