"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import {
  CONTACT_STATUSES,
  CONTACT_TYPES,
  INFLUENCE_LEVELS,
  PREFERRED_CONTACT_METHODS,
  RELATIONSHIP_STRENGTHS,
} from "@/lib/enums";
import { createContactSchema } from "../schema";
import type { ContactDTO } from "../types";
import { contactKeys } from "../hooks/use-contacts";
import { createContact, updateContact } from "../api/actions";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Checkbox } from "@/components/ui/checkbox";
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

type FormValues = z.input<typeof createContactSchema>;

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

function EnumSelect({
  field,
  options,
  labelFn,
  placeholder,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedby,
}: {
  field: { value?: string; onChange: (v: string | null) => void };
  options: readonly string[];
  labelFn: (v: string) => string;
  placeholder?: string;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  return (
    <Select value={field.value ?? ""} onValueChange={field.onChange}>
      <SelectTrigger
        id={id}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        className="w-full"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {labelFn(o)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ContactForm({ contact }: { contact?: ContactDTO }) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const isEdit = Boolean(contact);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      firstName: contact?.firstName ?? "",
      lastName: contact?.lastName ?? "",
      email: contact?.email ?? "",
      mobile: contact?.mobile ?? "",
      accountId: contact?.accountId,
      companyName: contact?.companyName ?? "",
      jobTitle: contact?.jobTitle ?? "",
      department: contact?.department ?? "",
      officePhone: contact?.officePhone ?? "",
      contactType: contact?.contactType,
      status: contact?.status ?? "active",
      decisionRole: contact?.decisionRole ?? "",
      influenceLevel: contact?.influenceLevel as never,
      relationshipStrength: contact?.relationshipStrength as never,
      preferredContactMethod: contact?.preferredContactMethod as never,
      city: contact?.city ?? "",
      country: contact?.country ?? "",
      notes: contact?.notes ?? "",
    },
  });

  const pending = isSubmitting;
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  // The employer can be a linked Account or a typed name. Editing a contact that
  // already has a typed name opens in manual mode so the value stays editable.
  const [manualCompany, setManualCompany] = useState(Boolean(contact?.companyName));

  function toggleManualCompany(next: boolean) {
    setManualCompany(next);
    // Clear whichever side just became unreachable, so a hidden value can't be
    // submitted behind a disabled control.
    if (next) setValue("accountId", undefined, { shouldValidate: true });
    else setValue("companyName", "", { shouldValidate: true });
  }

  const email = watch("email");
  const mobile = watch("mobile");
  const [dupKey, setDupKey] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setDupKey(`${(email ?? "").trim()}|${(mobile ?? "").trim()}`), 400);
    return () => clearTimeout(id);
  }, [email, mobile]);

  const { data: dupData } = useQuery({
    queryKey: ["contact-duplicates", dupKey, contact?.id],
    queryFn: async (): Promise<{ matches: { id: string; fullName: string; email?: string; mobile?: string }[] }> => {
      const sp = new URLSearchParams();
      if (email?.trim()) sp.set("email", email.trim());
      if (mobile?.trim()) sp.set("mobile", mobile.trim());
      if (contact?.id) sp.set("excludeId", contact.id);
      const res = await fetch(`/api/contacts/duplicates?${sp.toString()}`);
      if (!res.ok) return { matches: [] };
      return res.json();
    },
    enabled: Boolean((email?.trim() || mobile?.trim()) && dupKey),
  });
  const duplicates = dupData?.matches ?? [];

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const res =
      isEdit && contact
        ? await updateContact({ id: contact.id, patch: values as never })
        : await createContact(values as never);

    if (!res.ok) {
      if (res.fieldErrors) {
        for (const [key, messages] of Object.entries(res.fieldErrors)) {
          if (messages?.[0]) setError(key as keyof FormValues, { message: messages[0] });
        }
      }
      setFormError(res.error);
      return;
    }

    qc.invalidateQueries({ queryKey: contactKeys.all });
    toast.success(isEdit ? t("actions.updated") : t("actions.created"));
    router.push(`/contacts/${res.data.id}`);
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

      {duplicates.length > 0 && (
        <div className="border-warning/40 bg-warning/8 text-foreground flex items-start gap-3 rounded-lg border p-3 text-sm">
          <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">{t("common.duplicateWarning")}</p>
            <ul className="space-y-0.5">
              {duplicates.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/contacts/${d.id}`}
                    target="_blank"
                    className="text-accent rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {d.fullName}
                  </Link>
                  {(d.email || d.mobile) && (
                    <span className="text-muted-foreground"> — {[d.email, d.mobile].filter(Boolean).join(" · ")}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label={t("common.firstName")} error={err("firstName")}>
            <Input {...register("firstName")} />
          </Field>
          <Field label={t("common.lastName")} error={err("lastName")}>
            <Input {...register("lastName")} />
          </Field>
          <Field label={t("auth.email")} error={err("email")}>
            <Input type="email" {...register("email")} />
          </Field>
          <Field label={t("common.mobile")} error={err("mobile")}>
            <Input {...register("mobile")} />
          </Field>
          <Field label={t("common.accountCompany")} error={err("accountId")}>
            {(a11y) => (
              <div className="space-y-2">
                <Controller
                  control={control}
                  name="accountId"
                  render={({ field }) => (
                    <RemoteSelect
                      endpoint="/api/accounts/options"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t("common.none")}
                      allowNone
                      disabled={manualCompany}
                      triggerId={a11y.id}
                      aria-invalid={a11y["aria-invalid"]}
                      aria-describedby={a11y["aria-describedby"]}
                    />
                  )}
                />
                <label className="text-muted-foreground flex w-fit cursor-pointer items-center gap-2 text-xs">
                  <Checkbox checked={manualCompany} onCheckedChange={toggleManualCompany} />
                  {t("contacts.companyNotListed")}
                </label>
              </div>
            )}
          </Field>
          <Field label={t("common.companyName")} error={err("companyName")}>
            {/* Enabled only by the toggle — a contact's employer is either a
                linked Account or this hand-typed name, never both. */}
            <Input
              {...register("companyName")}
              disabled={!manualCompany}
              placeholder={manualCompany ? undefined : t("contacts.companyFromAccount")}
            />
          </Field>
          <Field label={t("common.jobTitle")} error={err("jobTitle")}>
            <Input {...register("jobTitle")} />
          </Field>
          <Field label={t("common.department")} error={err("department")}>
            <Input {...register("department")} />
          </Field>
          <Field label={t("common.officePhone")} error={err("officePhone")}>
            <Input {...register("officePhone")} />
          </Field>
          <Field label={t("common.decisionRole")} error={err("decisionRole")}>
            <Input {...register("decisionRole")} />
          </Field>
          <Field label={t("common.details")} error={err("contactType")}>
            {(a11y) => (
              <Controller
                control={control}
                name="contactType"
                render={({ field }) => (
                  <EnumSelect {...a11y} field={field} options={CONTACT_TYPES} labelFn={humanize} placeholder={t("common.none")} />
                )}
              />
            )}
          </Field>
          <Field label={t("common.status")} error={err("status")}>
            {(a11y) => (
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <EnumSelect {...a11y} field={field} options={CONTACT_STATUSES} labelFn={(s) => t(`status.contact.${s}`)} />
                )}
              />
            )}
          </Field>
          <Field label={t("common.influence")} error={err("influenceLevel")}>
            {(a11y) => (
              <Controller
                control={control}
                name="influenceLevel"
                render={({ field }) => (
                  <EnumSelect {...a11y} field={field} options={INFLUENCE_LEVELS} labelFn={humanize} placeholder={t("common.none")} />
                )}
              />
            )}
          </Field>
          <Field label={t("common.relationship")} error={err("relationshipStrength")}>
            {(a11y) => (
              <Controller
                control={control}
                name="relationshipStrength"
                render={({ field }) => (
                  <EnumSelect {...a11y} field={field} options={RELATIONSHIP_STRENGTHS} labelFn={humanize} placeholder={t("common.none")} />
                )}
              />
            )}
          </Field>
          <Field label={t("common.preferredContact")} error={err("preferredContactMethod")}>
            {(a11y) => (
              <Controller
                control={control}
                name="preferredContactMethod"
                render={({ field }) => (
                  <EnumSelect {...a11y} field={field} options={PREFERRED_CONTACT_METHODS} labelFn={humanize} placeholder={t("common.none")} />
                )}
              />
            )}
          </Field>
          <Field label={t("common.city")} error={err("city")}>
            <Input {...register("city")} />
          </Field>
          <Field label={t("common.country")} error={err("country")}>
            <Input {...register("country")} />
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
