"use client";

import * as React from "react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { ACCOUNT_STATUSES, PRIORITIES } from "@/lib/enums";
import { createAccountSchema } from "../schema";
import type { AccountDTO } from "../types";
import { accountKeys } from "../hooks/use-accounts";
import { createAccount, updateAccount } from "../api/actions";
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

type FormValues = z.input<typeof createAccountSchema>;

type ControlA11yProps = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/**
 * Accessible field wrapper: programmatically associates the <Label> with its
 * control via a generated id, wires aria-invalid / aria-describedby, and renders
 * the error message as a role="alert" region.
 *
 * `children` may be a single element (the id + aria props are cloned onto it) or
 * a render function — used for Controller-wrapped selects where the focusable
 * trigger lives several layers down and must receive the props explicitly.
 */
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
    | React.ReactElement<Partial<ControlA11yProps>>
    | ((props: ControlA11yProps) => React.ReactNode);
}) {
  const id = React.useId();
  const errId = error ? `${id}-err` : undefined;
  const a11y: ControlA11yProps = {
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

export function AccountForm({ account }: { account?: AccountDTO }) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const isEdit = Boolean(account);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      name: account?.name ?? "",
      status: account?.status ?? "prospect",
      industry: account?.industry ?? "",
      city: account?.city ?? "",
      country: account?.country ?? "",
      website: account?.website ?? "",
      mainPhone: account?.mainPhone ?? "",
      mainEmail: account?.mainEmail ?? "",
      priority: account?.priority,
      notes: account?.notes ?? "",
    },
  });

  const pending = isSubmitting;
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const res =
      isEdit && account
        ? await updateAccount({ id: account.id, patch: values as never })
        : await createAccount(values as never);

    if (!res.ok) {
      if (res.fieldErrors) {
        for (const [key, messages] of Object.entries(res.fieldErrors)) {
          if (messages?.[0]) setError(key as keyof FormValues, { message: messages[0] });
        }
      }
      setFormError(res.error);
      return;
    }

    qc.invalidateQueries({ queryKey: accountKeys.all });
    toast.success(isEdit ? t("actions.updated") : t("actions.created"));
    router.push(`/accounts/${res.data.id}`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-4">
      {formError && (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/8 text-destructive flex items-start gap-3 rounded-lg border p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p className="font-medium">{formError}</p>
        </div>
      )}

      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label={t("common.name")} error={err("name")}>
            <Input {...register("name")} />
          </Field>
          <Field label={t("common.status")} error={err("status")}>
            {(a11y) => (
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger {...a11y} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ACCOUNT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`status.account.${s}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label={t("common.industry")} error={err("industry")}>
            <Input {...register("industry")} />
          </Field>
          <Field label={t("common.city")} error={err("city")}>
            <Input {...register("city")} />
          </Field>
          <Field label={t("common.country")} error={err("country")}>
            <Input {...register("country")} />
          </Field>
          <Field label={t("common.website")} error={err("website")}>
            <Input {...register("website")} placeholder="https://" />
          </Field>
          <Field label={t("common.mainPhone")} error={err("mainPhone")}>
            <Input {...register("mainPhone")} />
          </Field>
          <Field label={t("common.mainEmail")} error={err("mainEmail")}>
            <Input type="email" {...register("mainEmail")} />
          </Field>
          <Field label={t("common.priority")} error={err("priority")}>
            {(a11y) => (
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(v) => field.onChange(v === "__none__" ? undefined : v)}
                  >
                    <SelectTrigger {...a11y} className="w-full">
                      <SelectValue placeholder={t("common.none")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">{t("common.none")}</SelectItem>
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
          <Field label={t("common.notes")} error={err("notes")} className="sm:col-span-2">
            <Textarea rows={3} {...register("notes")} />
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
