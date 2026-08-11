"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { updateLabelOverrides } from "../api/actions";
import type { LabelGroup, UpdateApprovalRulesInput } from "../schema";
import type { OrgProfile } from "@/config/org";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagsAdminCard } from "@/features/tags/components/tags-admin-card";
import type { TagUsageDTO } from "@/features/tags/api/queries";
import { GovernanceCard } from "./governance-card";
import { OrganizationCard } from "./organization-card";

export type LabelGroupData = {
  group: LabelGroup;
  title: string;
  items: { code: string; defaultLabel: string; override?: string }[];
};

/** Label + control with a programmatic association and an inline, role="alert" error. */
function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
}) {
  const id = React.useId();
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="grid grid-cols-[1fr_1.4fr] items-center gap-3">
      <Label htmlFor={id} className="text-muted-foreground text-xs font-normal">
        {label}
      </Label>
      <div className="space-y-1">
        {React.cloneElement(children, {
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": errId,
        })}
        {error && (
          <p id={errId} role="alert" className="text-destructive text-xs">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function GroupEditor({ data }: { data: LabelGroupData }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(data.items.map((i) => [i.code, i.override ?? ""])),
  );
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function save() {
    setFormError(null);
    start(async () => {
      const res = await updateLabelOverrides({ group: data.group, labels: values });
      if (!res.ok) {
        setFormError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(t("common.saved"));
      setDirty(false);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {data.title}
          </span>
          <div className="flex items-center gap-2">
            {dirty && (
              <span className="text-amber-ink text-[11px] font-medium" role="status">
                {t("admin.unsavedChanges")}
              </span>
            )}
            <Button size="sm" variant="outline" onClick={save} disabled={!dirty || pending}>
              <Save className="size-4" />
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>
        {formError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-xs"
          >
            {formError}
          </p>
        )}
        <div className="space-y-2">
          {data.items.map((item) => (
            <Field key={item.code} label={item.defaultLabel}>
              <Input
                value={values[item.code] ?? ""}
                placeholder={item.defaultLabel}
                onChange={(e) => {
                  setDirty(true);
                  setValues((p) => ({ ...p, [item.code]: e.target.value }));
                }}
                className="h-8 text-sm"
              />
            </Field>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminSettings({
  groups,
  orgProfile,
  approvalRules,
  tags,
}: {
  groups: LabelGroupData[];
  orgProfile: OrgProfile;
  approvalRules: UpdateApprovalRulesInput;
  tags: TagUsageDTO[];
}) {
  const t = useT();
  return (
    <div className="space-y-4 p-6">
      <p className="text-muted-foreground text-sm">{t("admin.labelsHint")}</p>
      <OrganizationCard profile={orgProfile} />
      <GovernanceCard rules={approvalRules} />
      <TagsAdminCard tags={tags} />
      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((g) => (
          <GroupEditor key={g.group} data={g} />
        ))}
      </div>
    </div>
  );
}
