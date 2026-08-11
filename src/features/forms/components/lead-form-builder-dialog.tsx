"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import type { z } from "zod";
import { useT } from "@/lib/i18n/provider";
import { ActionFailure } from "@/lib/errors";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/config";
import { FormAlert } from "@/components/shared/form-alert";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FORM_FIELD_KEYS, type FormFieldKey } from "../constants";
import { createLeadFormSchema } from "../schema";
import { slugifyFormName } from "../lib/slugify";
import type { LeadFormDTO } from "../types";
import { useCreateLeadForm, useUpdateLeadForm } from "../hooks/use-lead-forms";

type FormValues = z.input<typeof createLeadFormSchema>;
type FieldConfig = FormValues["fields"][number];

/** Label + control association with an optional hint and an inline role="alert" error. */
function Field({
  label,
  htmlFor,
  labelId,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  labelId?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const errId = error ? `${htmlFor ?? labelId}-err` : undefined;
  return (
    <div className={className ? `space-y-1.5 ${className}` : "space-y-1.5"}>
      <Label htmlFor={htmlFor} id={labelId}>
        {label}
      </Label>
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
            ...(htmlFor ? { id: htmlFor } : null),
            "aria-invalid": error ? true : undefined,
            "aria-describedby": errId,
          })
        : children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

function defaultsFrom(form?: LeadFormDTO): FormValues {
  if (!form) {
    return {
      name: "",
      slug: "",
      title: "",
      description: "",
      locale: "en",
      isActive: true,
      assignToId: "",
      fields: [
        { key: "name", required: false, order: 0 },
        { key: "email", required: true, order: 1 },
      ],
    };
  }
  return {
    name: form.name,
    slug: form.slug,
    title: form.title,
    description: form.description ?? "",
    locale: form.locale,
    isActive: form.isActive,
    assignToId: form.assignTo?.id ?? "",
    fields: form.fields.map((f, i) => ({
      key: f.key,
      label: f.label,
      required: f.required,
      order: i,
    })),
  };
}

export function LeadFormBuilderDialog({
  open,
  onOpenChange,
  form,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** When set, the dialog edits this form. */
  form?: LeadFormDTO;
}) {
  const t = useT();
  const baseId = React.useId();
  const create = useCreateLeadForm();
  const update = useUpdateLeadForm();
  const isEdit = Boolean(form);
  const pending = create.isPending || update.isPending;

  const slugTouched = React.useRef(isEdit);
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createLeadFormSchema),
    defaultValues: defaultsFrom(form),
  });

  React.useEffect(() => {
    if (!open) return;
    slugTouched.current = Boolean(form);
    setFormError(null);
    reset(defaultsFrom(form));
  }, [open, form, reset]);

  // Auto-derive the slug from the name until the user edits the slug manually.
  const nameValue = watch("name");
  React.useEffect(() => {
    if (isEdit || slugTouched.current) return;
    setValue("slug", slugifyFormName(nameValue ?? ""));
  }, [nameValue, isEdit, setValue]);

  const fieldRows = watch("fields") ?? [];
  const includedKeys = new Set(fieldRows.map((f) => f.key));
  const excluded = FORM_FIELD_KEYS.filter((k) => !includedKeys.has(k));

  const fieldsErr = errors.fields as unknown as
    | { message?: string; root?: { message?: string } }
    | undefined;
  const fieldsError = fieldsErr?.message ?? fieldsErr?.root?.message;

  const fieldLabel = (key: FormFieldKey) => t(`publicForm.fields.${key}`);

  function commitFields(next: FieldConfig[]) {
    setValue(
      "fields",
      next.map((f, i) => ({ ...f, order: i })),
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function moveField(idx: number, delta: number) {
    const target = idx + delta;
    if (target < 0 || target >= fieldRows.length) return;
    const next = [...fieldRows];
    [next[idx], next[target]] = [next[target], next[idx]];
    commitFields(next);
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const payload = {
      ...values,
      description: values.description?.trim() ? values.description.trim() : undefined,
      fields: values.fields.map((f, i) => ({
        key: f.key,
        label: f.label?.trim() ? f.label.trim() : undefined,
        required: Boolean(f.required),
        order: i,
      })),
    };
    try {
      if (form) await update.mutateAsync({ id: form.id, patch: payload as never });
      else await create.mutateAsync(payload as never);
      onOpenChange(false);
    } catch (e) {
      if (e instanceof ActionFailure) {
        if (e.fieldErrors) {
          for (const [key, messages] of Object.entries(e.fieldErrors)) {
            if (messages?.[0]) setError(key as keyof FormValues, { message: messages[0] });
          }
        }
        setFormError(e.message);
      } else {
        setFormError(e instanceof Error ? e.message : t("common.errorLoading"));
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? t("forms.editForm") : t("forms.newForm")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <FormAlert tone="destructive" className="sm:col-span-2">
              {formError}
            </FormAlert>
          )}

          <Field label={t("forms.name")} htmlFor={`${baseId}-name`} error={errors.name?.message}>
            <Input placeholder={t("forms.namePlaceholder")} {...register("name")} />
          </Field>
          <Field
            label={t("forms.slug")}
            htmlFor={`${baseId}-slug`}
            hint={t("forms.slugHint")}
            error={errors.slug?.message}
          >
            <Input
              dir="ltr"
              className="font-mono"
              {...register("slug", {
                onChange: () => {
                  slugTouched.current = true;
                },
              })}
            />
          </Field>
          <Field
            label={t("forms.formTitle")}
            htmlFor={`${baseId}-title`}
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input {...register("title")} />
          </Field>
          <Field
            label={t("forms.formDescription")}
            htmlFor={`${baseId}-description`}
            error={errors.description?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={3} {...register("description")} />
          </Field>

          <Field
            label={t("forms.language")}
            htmlFor={`${baseId}-locale`}
            error={errors.locale?.message}
          >
            <Controller
              control={control}
              name="locale"
              render={({ field }) => (
                <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                  <SelectTrigger id={`${baseId}-locale`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {LOCALE_LABELS[l]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            label={t("forms.assignTo")}
            labelId={`${baseId}-assign-lbl`}
            error={errors.assignToId?.message}
          >
            <Controller
              control={control}
              name="assignToId"
              render={({ field }) => (
                <RemoteSelect
                  endpoint="/api/users/options"
                  value={field.value || undefined}
                  onChange={(v) => field.onChange(v ?? "")}
                  placeholder={t("forms.assignTo")}
                  aria-labelledby={`${baseId}-assign-lbl`}
                  aria-invalid={errors.assignToId ? true : undefined}
                />
              )}
            />
          </Field>

          <div className="flex items-center gap-2 sm:col-span-2">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  id={`${baseId}-active`}
                  checked={Boolean(field.value)}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                />
              )}
            />
            <Label htmlFor={`${baseId}-active`}>{t("forms.active")}</Label>
          </div>

          <div className="bg-surface-sunken rounded-lg p-3 sm:col-span-2">
            <p className="text-sm font-medium">{t("forms.fieldsTitle")}</p>
            <p className="text-muted-foreground mt-0.5 text-xs">{t("forms.fieldsHint")}</p>
            <div className="mt-2 space-y-1">
              {fieldRows.map((row, idx) => (
                <div
                  key={row.key}
                  className="bg-card flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md px-2.5 py-2"
                >
                  <span className="flex w-36 shrink-0 items-center gap-2">
                    <Checkbox
                      checked
                      aria-label={t("forms.includeField").replace("{field}", fieldLabel(row.key))}
                      onCheckedChange={() =>
                        commitFields(fieldRows.filter((f) => f.key !== row.key))
                      }
                    />
                    <span className="truncate text-sm">{fieldLabel(row.key)}</span>
                  </span>
                  <Input
                    value={row.label ?? ""}
                    placeholder={t("forms.customLabel")}
                    aria-label={`${fieldLabel(row.key)} — ${t("forms.customLabel")}`}
                    // Matches the schema's label max(60) so an over-long label can't
                    // silently fail the whole-config save with an unsurfaced error.
                    maxLength={60}
                    className="h-7 min-w-28 flex-1 text-xs"
                    onChange={(e) =>
                      commitFields(
                        fieldRows.map((f) =>
                          f.key === row.key ? { ...f, label: e.target.value || undefined } : f,
                        ),
                      )
                    }
                  />
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Switch
                      size="sm"
                      checked={Boolean(row.required)}
                      aria-label={`${fieldLabel(row.key)} — ${t("forms.fieldRequired")}`}
                      onCheckedChange={(v) =>
                        commitFields(
                          fieldRows.map((f) =>
                            f.key === row.key ? { ...f, required: Boolean(v) } : f,
                          ),
                        )
                      }
                    />
                    <span className="text-muted-foreground text-xs">
                      {t("forms.fieldRequired")}
                    </span>
                  </span>
                  <span className="flex shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("forms.moveUp")}
                      disabled={idx === 0}
                      onClick={() => moveField(idx, -1)}
                    >
                      <ChevronUp className="size-3.5" aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("forms.moveDown")}
                      disabled={idx === fieldRows.length - 1}
                      onClick={() => moveField(idx, 1)}
                    >
                      <ChevronDown className="size-3.5" aria-hidden />
                    </Button>
                  </span>
                </div>
              ))}
              {excluded.map((key) => (
                <div key={key} className="flex items-center gap-2 rounded-md px-2.5 py-2">
                  <Checkbox
                    checked={false}
                    aria-label={t("forms.includeField").replace("{field}", fieldLabel(key))}
                    onCheckedChange={() =>
                      commitFields([...fieldRows, { key, required: false, order: fieldRows.length }])
                    }
                  />
                  <span className="text-muted-foreground truncate text-sm">{fieldLabel(key)}</span>
                </div>
              ))}
            </div>
            {fieldsError && (
              <p role="alert" className="text-destructive mt-2 text-xs">
                {t("forms.emailOrMobileRule")}
              </p>
            )}
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
