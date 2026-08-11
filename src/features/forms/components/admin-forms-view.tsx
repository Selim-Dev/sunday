"use client";

import * as React from "react";
import { toast } from "sonner";
import { Copy, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { LeadFormDTO } from "../types";
import { useDeleteLeadForm, useLeadForms, useToggleLeadForm } from "../hooks/use-lead-forms";
import { LeadFormBuilderDialog } from "./lead-form-builder-dialog";

function FormRow({ form, onEdit }: { form: LeadFormDTO; onEdit: (f: LeadFormDTO) => void }) {
  const t = useT();
  const toggle = useToggleLeadForm();
  const del = useDeleteLeadForm();
  const pending = toggle.isPending || del.isPending;

  function copyLink() {
    navigator.clipboard
      .writeText(`${window.location.origin}/f/${form.slug}`)
      .then(() => toast.success(t("forms.linkCopied")))
      .catch(() => undefined);
  }

  return (
    <Card className="transition-shadow duration-150 hover:shadow-md">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="text-accent size-4 shrink-0" aria-hidden />
            <span className="truncate font-medium">{form.name}</span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {form.locale}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs">
            <a
              href={`/f/${form.slug}`}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              aria-label={t("forms.openForm")}
              className="hover:text-foreground font-mono underline underline-offset-2"
            >
              /f/{form.slug}
            </a>
            <span aria-hidden>·</span>
            <span>
              {t("forms.submissions")}: <span className="tabular">{form.submissionCount}</span>
            </span>
            {form.assignTo && (
              <>
                <span aria-hidden>·</span>
                <span className="truncate">{form.assignTo.name}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("forms.copyLink")}
            onClick={copyLink}
            className="text-muted-foreground hover:text-foreground"
          >
            <Copy className="size-4" aria-hidden />
          </Button>
          <Switch
            checked={form.isActive}
            disabled={pending}
            aria-label={t("forms.toggleAria")
              .replace("{name}", form.name)
              .replace("{state}", form.isActive ? t("admin.on") : t("admin.off"))}
            onCheckedChange={(v) => toggle.mutate({ id: form.id, isActive: Boolean(v) })}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={pending}
            aria-label={t("forms.editForm")}
            onClick={() => onEdit(form)}
          >
            <Pencil className="size-4" aria-hidden />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={pending}
                  aria-label={t("forms.deleteForm")}
                  className="text-muted-foreground hover:text-destructive"
                />
              }
            >
              <Trash2 className="size-4" aria-hidden />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("forms.deleteForm")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("forms.deleteConfirm").replace("{name}", form.name)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={() => del.mutate({ id: form.id })}
                >
                  {t("common.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminFormsView() {
  const t = useT();
  const { data, isLoading, isError, refetch } = useLeadForms();
  const [builderOpen, setBuilderOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LeadFormDTO | undefined>(undefined);

  function openCreate() {
    setEditing(undefined);
    setBuilderOpen(true);
  }

  function openEdit(f: LeadFormDTO) {
    setEditing(f);
    setBuilderOpen(true);
  }

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground max-w-xl text-sm">{t("forms.hint")}</p>
        <Button onClick={openCreate}>
          <Plus className="size-4" aria-hidden />
          {t("forms.newForm")}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label={t("common.loading")}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="shimmer h-16 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="border-border bg-card flex flex-col items-center gap-2 rounded-md border py-12">
          <p role="alert" className="text-muted-foreground text-sm">
            {t("common.errorLoading")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={t("forms.emptyTitle")}
          description={t("forms.emptyDescription")}
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              {t("forms.newForm")}
            </Button>
          }
          className="border-border bg-card rounded-md border"
        />
      ) : (
        <div className="space-y-3">
          {rows.map((f) => (
            <FormRow key={f.id} form={f} onEdit={openEdit} />
          ))}
        </div>
      )}

      <LeadFormBuilderDialog open={builderOpen} onOpenChange={setBuilderOpen} form={editing} />
    </div>
  );
}
