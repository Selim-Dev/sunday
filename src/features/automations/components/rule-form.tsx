"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { PRIORITIES } from "@/lib/enums";
import { getStatusMeta } from "@/config/status";
import { useLabelOverrides } from "@/components/providers/label-provider";
import { FormAlert } from "@/components/shared/form-alert";
import { RemoteSelect } from "@/components/shared/remote-select";
import {
  AUTOMATION_MODULES,
  AUTOMATABLE_MODULES,
  MODULE_EVENTS,
  SETTABLE_FIELDS_BY_MODULE,
  AUTOMATION_ACTION_TYPES,
  CONDITION_FIELDS,
  CONDITION_OPS,
  type AutomationActionType,
  type AutomationEvent,
  type AutomationModule,
  type ConditionFieldDef,
  type ConditionOp,
} from "@/features/automations/constants";
import { createAutomationSchema } from "@/features/automations/schema";
import { createAutomation, updateAutomation } from "@/features/automations/api/actions";
import type { AutomationRuleDTO } from "@/features/automations/api/queries";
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

type FormValues = z.input<typeof createAutomationSchema>;
type ConditionRow = { field: string; op: ConditionOp; value: string };

const OP_SYMBOL: Record<ConditionOp, string> = { eq: "=", ne: "≠", gte: "≥", lte: "≤" };
const OP_LABEL_KEY: Record<ConditionOp, string> = {
  eq: "automations.opEq",
  ne: "automations.opNe",
  gte: "automations.opGte",
  lte: "automations.opLte",
};

const SCORE_BANDS = ["hot", "warm", "cold"] as const;

function defaultParams(type: AutomationActionType): Record<string, string> {
  switch (type) {
    case "createTask":
      return { title: "", dueInDays: "3" };
    case "notify":
      return { title: "" };
    case "setField":
      return { field: "priority", value: "" };
    default:
      return {};
  }
}

function toConditionRows(initial?: AutomationRuleDTO): ConditionRow[] {
  if (!initial) return [];
  return initial.conditions.map((c) => ({
    field: c.field ?? "",
    op: (CONDITION_OPS as readonly string[]).includes(c.op ?? "") ? (c.op as ConditionOp) : "eq",
    value: c.value == null ? "" : String(c.value),
  }));
}

function toActionRows(initial?: AutomationRuleDTO): { type: AutomationActionType; params: Record<string, string> }[] {
  if (!initial) return [{ type: "createTask", params: defaultParams("createTask") }];
  const rows = initial.actions.map((a) => ({
    type: (AUTOMATION_ACTION_TYPES as readonly string[]).includes(a.type ?? "")
      ? (a.type as AutomationActionType)
      : ("notify" as AutomationActionType),
    params: Object.fromEntries(
      Object.entries(a.params ?? {}).map(([k, v]) => [k, v == null ? "" : String(v)]),
    ),
  }));
  return rows.length ? rows : [{ type: "createTask", params: defaultParams("createTask") }];
}

type FieldA11y = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

/** Label + control with a programmatic association, a required marker and an inline error. */
function Field({
  label,
  error,
  required,
  className,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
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

/** Builder for create + edit — conditions repeater ("Only if") and actions repeater ("Then do"). */
export function RuleForm({
  initial,
  onDone,
}: {
  initial?: AutomationRuleDTO;
  onDone: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const overrides = useLabelOverrides();
  const [pending, start] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const defaultModule = ((): AutomationModule => {
    const m = initial?.module;
    return m && (AUTOMATION_MODULES as readonly string[]).includes(m)
      ? (m as AutomationModule)
      : "lead";
  })();
  const defaultEvent = ((): AutomationEvent => {
    const valid = MODULE_EVENTS[defaultModule] ?? MODULE_EVENTS.lead;
    const e = initial?.event as AutomationEvent | undefined;
    return e && valid.includes(e) ? e : valid[0];
  })();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    reset: resetForm,
    formState: { errors, submitCount },
  } = useForm<FormValues>({
    resolver: zodResolver(createAutomationSchema),
    defaultValues: {
      name: initial?.name ?? "",
      module: defaultModule,
      event: defaultEvent,
      conditions: toConditionRows(initial),
      actions: toActionRows(initial),
    },
  });

  const activeModule = useWatch({ control, name: "module" });
  const conditions = useWatch({ control, name: "conditions" }) ?? [];
  const actions = useWatch({ control, name: "actions" }) ?? [];
  const fieldDefs = CONDITION_FIELDS[activeModule];

  function valueLabel(def: ConditionFieldDef, value: string): string {
    if (def.statusEntity) {
      const meta = getStatusMeta(def.statusEntity, value);
      if (meta) return overrides[meta.labelKey] ?? t(meta.labelKey);
    }
    return humanize(value);
  }

  function opsFor(def: ConditionFieldDef | undefined): readonly ConditionOp[] {
    // ≥ / ≤ only make sense for numeric fields; legacy/unknown fields get eq/ne.
    return def?.kind === "number" ? CONDITION_OPS : (["eq", "ne"] as const);
  }

  function setCondition(i: number, patch: Partial<ConditionRow>) {
    if (patch.field !== undefined) setValue(`conditions.${i}.field`, patch.field);
    if (patch.op !== undefined) setValue(`conditions.${i}.op`, patch.op);
    if (patch.value !== undefined) setValue(`conditions.${i}.value`, patch.value);
  }

  function addCondition() {
    setValue("conditions", [
      ...conditions,
      { field: fieldDefs[0]?.key ?? "", op: "eq", value: "" },
    ]);
  }

  function removeCondition(i: number) {
    setValue(
      "conditions",
      conditions.filter((_, idx) => idx !== i),
    );
  }

  function setActionType(i: number, type: AutomationActionType) {
    setValue(`actions.${i}.type`, type);
    setValue(`actions.${i}.params`, defaultParams(type));
  }

  function setParam(i: number, key: string, value: string) {
    const cur = getValues(`actions.${i}.params`) ?? {};
    setValue(`actions.${i}.params`, { ...cur, [key]: value });
  }

  function addAction() {
    setValue("actions", [...actions, { type: "notify", params: defaultParams("notify") }]);
  }

  function removeAction(i: number) {
    setValue(
      "actions",
      actions.filter((_, idx) => idx !== i),
    );
  }

  function changeModule(next: AutomationModule) {
    setValue("module", next);
    // The condition whitelist + firing events differ per module; actions carry over.
    setValue("conditions", []);
    const events = MODULE_EVENTS[next];
    if (!events.includes(getValues("event"))) setValue("event", events[0]);
    // setField targets are module-specific: a carried-over field the new module
    // can't set would fail zod at submit with no visible error. Retarget it to a
    // field the new module supports.
    const settable = SETTABLE_FIELDS_BY_MODULE[next];
    (getValues("actions") ?? []).forEach((a, i) => {
      const field = a.type === "setField" ? (a.params?.field as string | undefined) : undefined;
      if (field && !settable.includes(field)) {
        setValue(`actions.${i}.params`, { field: settable[0] ?? "", value: "" });
      }
    });
  }

  function reset() {
    resetForm({
      name: "",
      module: getValues("module"),
      event: getValues("event"),
      conditions: [],
      actions: [{ type: "createTask", params: defaultParams("createTask") }],
    });
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const acts = values.actions ?? [];
    // assignOwner needs an explicit owner; setField needs a non-empty value —
    // both surface inline via submitCount, so just block submission here.
    if (acts.some((a) => a.type === "assignOwner" && !a.params?.userId)) return;
    if (acts.some((a) => a.type === "setField" && !a.params?.value?.trim())) return;

    const payload = {
      name: values.name.trim(),
      module: values.module,
      event: values.event,
      conditions: (values.conditions ?? []).map((c) => ({
        field: c.field,
        op: c.op,
        value: c.value.trim(),
      })),
      actions: acts.map((a) => ({
        type: a.type,
        params: Object.fromEntries(Object.entries(a.params ?? {}).filter(([, v]) => v !== "")),
      })),
    };
    start(async () => {
      const res = initial
        ? await updateAutomation({ id: initial.id, ...payload })
        : await createAutomation(payload);
      if (!res.ok) {
        setFormError(res.error);
        for (const [key, msgs] of Object.entries(res.fieldErrors ?? {})) {
          if (msgs?.length) setError(key as FieldPath<FormValues>, { message: msgs.join(", ") });
        }
        toast.error(res.error);
        return;
      }
      toast.success(initial ? t("automations.updated") : t("common.saved"));
      if (!initial) reset();
      router.refresh();
      onDone();
    });
  }, () => {
    // Safety net: never let a zod-blocked submit no-op silently (e.g. a setField
    // targeting a field the module can't set) — surface a form-level prompt.
    setFormError(t("common.checkFields"));
  });

  return (
    <Card>
      <CardContent className="pt-5">
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold">
              {initial
                ? t("automations.editing").replace("{name}", initial.name)
                : t("automations.newRule")}
            </h3>
            {initial && (
              <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={pending}>
                {t("automations.cancelEdit")}
              </Button>
            )}
          </div>

          {formError && <FormAlert>{formError}</FormAlert>}

          <Field label={t("common.name")} required error={errors.name?.message}>
            <Input {...register("name")} placeholder={t("automations.namePlaceholder")} />
          </Field>

          <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
            <Field label={t("automations.module")}>
              {(a11y) => (
                <Controller
                  control={control}
                  name="module"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v && changeModule(v as AutomationModule)}
                    >
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AUTOMATABLE_MODULES.map((m) => (
                          <SelectItem key={m} value={m}>
                            {t(`automations.moduleLabel.${m}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>
            <Field label={t("automations.event")}>
              {(a11y) => (
                <Controller
                  control={control}
                  name="event"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v && field.onChange(v as AutomationEvent)}
                    >
                      <SelectTrigger className="w-full" {...a11y}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MODULE_EVENTS[activeModule].map((e) => (
                          <SelectItem key={e} value={e}>
                            {t(`automations.eventLabel.${e}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>
          </div>

          <div className="space-y-2">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
              {t("automations.conditionsTitle")}
            </span>
            {fieldDefs.length === 0 ? (
              <p className="text-muted-foreground text-xs">{t("automations.noConditionFields")}</p>
            ) : (
              <>
                {conditions.map((row, i) => {
                  const def = fieldDefs.find((f) => f.key === row.field);
                  const legacyField = row.field !== "" && !def;
                  const ops = opsFor(def);
                  const rowInvalid = submitCount > 0 && (!row.field || !row.value.trim());
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
                        <Select
                          value={row.field}
                          onValueChange={(v) =>
                            v && setCondition(i, { field: v, op: "eq", value: "" })
                          }
                        >
                          <SelectTrigger
                            className="w-full"
                            aria-label={t("automations.conditionField")}
                            aria-invalid={rowInvalid || undefined}
                          >
                            <SelectValue placeholder={t("automations.conditionField")} />
                          </SelectTrigger>
                          <SelectContent>
                            {fieldDefs.map((f) => (
                              <SelectItem key={f.key} value={f.key}>
                                {t(`automations.fieldLabel.${f.key}`)}
                              </SelectItem>
                            ))}
                            {legacyField && <SelectItem value={row.field}>{row.field}</SelectItem>}
                          </SelectContent>
                        </Select>
                        <Select
                          value={row.op}
                          onValueChange={(v) => v && setCondition(i, { op: v as ConditionOp })}
                        >
                          <SelectTrigger
                            className="w-full sm:w-24"
                            aria-label={t("automations.conditionOp")}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ops.map((op) => (
                              <SelectItem key={op} value={op}>
                                {OP_SYMBOL[op]} {t(OP_LABEL_KEY[op])}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {def?.kind === "enum" ? (
                          <Select
                            value={row.value}
                            onValueChange={(v) => v && setCondition(i, { value: v })}
                          >
                            <SelectTrigger
                              className="w-full"
                              aria-label={t("automations.conditionValue")}
                              aria-invalid={rowInvalid || undefined}
                            >
                              <SelectValue placeholder={t("automations.conditionValue")} />
                            </SelectTrigger>
                            <SelectContent>
                              {(def.values ?? []).map((v) => (
                                <SelectItem key={v} value={v}>
                                  {valueLabel(def, v)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : def?.kind === "user" ? (
                          <RemoteSelect
                            endpoint="/api/users/options"
                            value={row.value || undefined}
                            onChange={(v) => setCondition(i, { value: v ?? "" })}
                            placeholder={t("automations.conditionValue")}
                            aria-invalid={rowInvalid || undefined}
                          />
                        ) : (
                          <Input
                            type={def?.kind === "number" ? "number" : "text"}
                            value={row.value}
                            onChange={(e) => setCondition(i, { value: e.target.value })}
                            aria-label={t("automations.conditionValue")}
                            aria-invalid={rowInvalid || undefined}
                          />
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("automations.removeCondition")}
                          className="text-muted-foreground hover:text-destructive self-end sm:self-auto sm:justify-self-end"
                          onClick={() => removeCondition(i)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </div>
                      {rowInvalid && (
                        <p role="alert" className="text-destructive text-xs">
                          {t("automations.conditionIncomplete")}
                        </p>
                      )}
                    </div>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={conditions.length >= 5}
                  onClick={addCondition}
                >
                  <Plus className="size-3.5" aria-hidden />
                  {t("automations.addCondition")}
                </Button>
              </>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
              {t("automations.actionsTitle")}
            </span>
            {actions.map((row, i) => {
              const params = row.params ?? {};
              return (
                <div key={i} className="border-border space-y-3 rounded-md border p-3">
                  <div className="flex items-center gap-2">
                    <Select
                      value={row.type}
                      onValueChange={(v) => v && setActionType(i, v as AutomationActionType)}
                    >
                      <SelectTrigger className="w-full" aria-label={t("automations.thenDo")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AUTOMATION_ACTION_TYPES.map((a) => (
                          <SelectItem key={a} value={a}>
                            {t(`automations.actionLabel.${a}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={actions.length <= 1}
                      aria-label={t("automations.removeAction")}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => removeAction(i)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>

                  {(row.type === "createTask" || row.type === "notify") && (
                    <Field label={t("automations.title")}>
                      <Input
                        value={params.title ?? ""}
                        onChange={(e) => setParam(i, "title", e.target.value)}
                      />
                    </Field>
                  )}
                  {row.type === "createTask" && (
                    <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
                      <Field label={t("automations.dueInDays")}>
                        <Input
                          type="number"
                          value={params.dueInDays ?? "3"}
                          onChange={(e) => setParam(i, "dueInDays", e.target.value)}
                        />
                      </Field>
                      <Field label={t("automations.assignee")}>
                        {(a11y) => (
                          <RemoteSelect
                            endpoint="/api/users/options"
                            value={params.userId || undefined}
                            onChange={(v) => setParam(i, "userId", v ?? "")}
                            placeholder={t("common.optional")}
                            allowNone
                            triggerId={a11y.id}
                          />
                        )}
                      </Field>
                    </div>
                  )}
                  {row.type === "notify" && (
                    <Field label={t("automations.recipient")}>
                      {(a11y) => (
                        <RemoteSelect
                          endpoint="/api/users/options"
                          value={params.userId || undefined}
                          onChange={(v) => setParam(i, "userId", v ?? "")}
                          placeholder={t("common.optional")}
                          allowNone
                          triggerId={a11y.id}
                        />
                      )}
                    </Field>
                  )}
                  {row.type === "assignOwner" && (
                    <Field
                      label={t("common.owner")}
                      required
                      error={submitCount > 0 && !params.userId ? t("common.required") : undefined}
                    >
                      {(a11y) => (
                        <RemoteSelect
                          endpoint="/api/users/options"
                          value={params.userId || undefined}
                          onChange={(v) => setParam(i, "userId", v ?? "")}
                          placeholder={t("common.owner")}
                          triggerId={a11y.id}
                          aria-invalid={a11y["aria-invalid"]}
                          aria-describedby={a11y["aria-describedby"]}
                        />
                      )}
                    </Field>
                  )}
                  {row.type === "setField" && (
                    <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
                      <Field label={t("automations.field")}>
                        {(a11y) => (
                          <Select
                            value={params.field ?? "priority"}
                            onValueChange={(v) =>
                              v && setValue(`actions.${i}.params`, { field: v, value: "" })
                            }
                          >
                            <SelectTrigger className="w-full" id={a11y.id}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SETTABLE_FIELDS_BY_MODULE[activeModule].map((f) => (
                                <SelectItem key={f} value={f}>
                                  {t(`automations.fieldLabel.${f}`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </Field>
                      <Field
                        label={t("automations.value")}
                        required
                        error={submitCount > 0 && !params.value?.trim() ? t("common.required") : undefined}
                      >
                        {(a11y) =>
                          params.field === "nextStep" ? (
                            <Input
                              id={a11y.id}
                              value={params.value ?? ""}
                              onChange={(e) => setParam(i, "value", e.target.value)}
                            />
                          ) : (
                            <Select
                              value={params.value ?? ""}
                              onValueChange={(v) => v && setParam(i, "value", v)}
                            >
                              <SelectTrigger className="w-full" id={a11y.id}>
                                <SelectValue placeholder={t("automations.value")} />
                              </SelectTrigger>
                              <SelectContent>
                                {(params.field === "scoreBand" ? SCORE_BANDS : PRIORITIES).map(
                                  (v) => (
                                    <SelectItem key={v} value={v}>
                                      {humanize(v)}
                                    </SelectItem>
                                  ),
                                )}
                              </SelectContent>
                            </Select>
                          )
                        }
                      </Field>
                    </div>
                  )}
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={actions.length >= 5}
              onClick={addAction}
            >
              <Plus className="size-3.5" aria-hidden />
              {t("automations.addAction")}
            </Button>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={pending}>
              {initial ? <Save className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
              {pending ? t("common.saving") : initial ? t("common.save") : t("automations.addRule")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
