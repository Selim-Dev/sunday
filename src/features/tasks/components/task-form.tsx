"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useSessionUser } from "@/components/providers/session-provider";
import { PRIORITIES, TASK_STATUSES } from "@/lib/enums";
import { createTaskSchema } from "../schema";
import type { TaskDTO } from "../types";
import { useCreateTask, useUpdateTask } from "../hooks/use-tasks";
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

type FormValues = z.input<typeof createTaskSchema>;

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
  children: React.ReactElement | ((a11y: FieldA11y) => React.ReactElement);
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
        : React.cloneElement(
            children as React.ReactElement<Partial<FieldA11y>>,
            a11y,
          )}
      {error && (
        <p id={errId} role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

export function TaskForm({ task }: { task?: TaskDTO }) {
  const t = useT();
  const router = useRouter();
  const user = useSessionUser();
  const create = useCreateTask();
  const update = useUpdateTask();
  const isEdit = Boolean(task);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: task?.title ?? "",
      assignedToId: task?.assignedToId ?? user.userId,
      dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      status: task?.status ?? "notStarted",
      priority: task?.priority,
      description: task?.description ?? "",
    },
  });

  const [formError, setFormError] = React.useState<string | null>(null);
  const pending = create.isPending || update.isPending;
  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const action = isEdit && task ? update.mutateAsync({ id: task.id, patch: values as never }) : create.mutateAsync(values as never);
    try {
      const res = (await action) as { id: string };
      router.push(`/tasks/${res.id}`);
    } catch (e) {
      const result = (e as { result?: { ok: false; error: string; fieldErrors?: Record<string, string[]> } }).result;
      if (result && result.ok === false) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (messages?.[0]) setError(field as keyof FormValues, { message: messages[0] });
          }
        }
        setFormError(result.error);
      } else {
        setFormError(e instanceof Error ? e.message : t("common.errorLoading"));
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-4">
      {formError && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label={t("common.name")} error={err("title")} className="sm:col-span-2">
            <Input {...register("title")} />
          </Field>
          <Field label={t("common.assignee")} error={err("assignedToId")}>
            {(a11y) => (
              <Controller
                control={control}
                name="assignedToId"
                render={({ field }) => (
                  <RemoteSelect
                    endpoint="/api/users/options"
                    triggerId={a11y.id}
                    aria-invalid={a11y["aria-invalid"]}
                    aria-describedby={a11y["aria-describedby"]}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            )}
          </Field>
          <Field label={t("common.dueDate")} error={err("dueDate")}>
            <Input type="date" {...register("dueDate")} />
          </Field>
          <Field label={t("common.status")} error={err("status")}>
            {(a11y) => (
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" {...a11y}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`status.task.${s}`)}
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
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(v) => field.onChange(v === "__none__" ? undefined : v)}
                  >
                    <SelectTrigger className="w-full" {...a11y}>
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
