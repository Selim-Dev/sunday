"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Lock, Save } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { cn } from "@/lib/utils";
import {
  ROLE_KEYS,
  ROLE_LABEL_KEYS,
  MODULES,
  PERMISSION_ACTIONS,
  ACCESS_SCOPES,
  type RoleKey,
  type ModuleKey,
  type PermissionAction,
  type AccessScope,
  type PermissionMatrix,
} from "@/config/rbac.config";
import { updateRolePermissions } from "../api/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function cellFor(matrix: PermissionMatrix, m: ModuleKey) {
  return matrix[m] ?? { actions: [], scope: "own" as AccessScope };
}

function RoleEditor({ roleKey, initial }: { roleKey: RoleKey; initial: PermissionMatrix }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<PermissionMatrix>(initial);
  const [dirty, setDirty] = useState(false);

  function toggleAction(m: ModuleKey, a: PermissionAction) {
    setDirty(true);
    setDraft((prev) => {
      const cell = cellFor(prev, m);
      const has = cell.actions.includes(a);
      const actions = has ? cell.actions.filter((x) => x !== a) : [...cell.actions, a];
      return { ...prev, [m]: { actions, scope: cell.scope } };
    });
  }

  function setScope(m: ModuleKey, scope: AccessScope) {
    setDirty(true);
    setDraft((prev) => ({ ...prev, [m]: { actions: cellFor(prev, m).actions, scope } }));
  }

  function save() {
    start(async () => {
      const res = await updateRolePermissions({ roleKey, permissions: draft as never });
      if (!res.ok) {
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
          <h3 className="font-display text-base font-semibold">{t(ROLE_LABEL_KEYS[roleKey])}</h3>
          <div className="flex items-center gap-2">
            {dirty && (
              <span className="text-amber-ink text-[11px] font-medium" role="status">
                {t("admin.unsavedChanges")}
              </span>
            )}
            <Button size="sm" onClick={save} disabled={!dirty || pending}>
              <Save className="size-4" />
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>

        {/* Dense permission matrix — sticky first column + sticky header row, keyboard-traversable cells */}
        <div className="border-border overflow-auto rounded-md border">
          <table
            className="w-full border-collapse text-xs"
            aria-label={t("admin.permissionsMatrix")}
          >
            <thead>
              <tr>
                <th
                  scope="col"
                  className="bg-surface-sunken text-muted-foreground sticky inset-s-0 top-0 z-20 border-b border-border ps-3 pe-2 py-2 text-start text-[10px] font-semibold tracking-wide uppercase"
                >
                  {t("admin.moduleColumn")}
                </th>
                {PERMISSION_ACTIONS.map((a) => (
                  <th
                    key={a}
                    scope="col"
                    className="bg-surface-sunken text-muted-foreground sticky top-0 z-10 border-b border-border px-1.5 py-2 text-center font-mono text-[10px] font-medium whitespace-nowrap"
                  >
                    {a}
                  </th>
                ))}
                <th
                  scope="col"
                  className="bg-surface-sunken text-muted-foreground sticky top-0 z-10 border-b border-border px-2 py-2 text-start text-[10px] font-semibold tracking-wide uppercase whitespace-nowrap"
                >
                  {t("admin.scopeColumn")}
                </th>
              </tr>
            </thead>
            <tbody>
              {MODULES.map((m) => {
                const cell = cellFor(draft, m);
                return (
                  <tr key={m} className="hover:bg-hover">
                    <th
                      scope="row"
                      className="bg-card sticky inset-s-0 z-10 border-b border-border ps-3 pe-2 py-1.5 text-start text-sm font-medium capitalize whitespace-nowrap"
                    >
                      {humanize(m)}
                    </th>
                    {PERMISSION_ACTIONS.map((a) => {
                      const on = cell.actions.includes(a);
                      const stateLabel = on ? t("admin.on") : t("admin.off");
                      const ariaLabel = t("admin.permissionToggle")
                        .replace("{action}", a)
                        .replace("{module}", humanize(m))
                        .replace("{state}", stateLabel);
                      return (
                        <td
                          key={a}
                          className="border-b border-border p-0 text-center"
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            aria-label={ariaLabel}
                            onClick={() => toggleAction(m, a)}
                            className={cn(
                              "ease-[--ease-spring] grid h-7 w-full cursor-pointer place-items-center transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                              on
                                ? "bg-selected text-amber-ink"
                                : "text-transparent hover:bg-hover",
                            )}
                          >
                            <Check className="size-3.5" aria-hidden />
                          </button>
                        </td>
                      );
                    })}
                    <td className="border-b border-border px-2 py-1.5">
                      <Select value={cell.scope} onValueChange={(v) => v && setScope(m, v as AccessScope)}>
                        <SelectTrigger className="h-7 w-24 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACCESS_SCOPES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {t(`common.scope.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminRoles({ matrix }: { matrix: Record<RoleKey, PermissionMatrix> }) {
  const t = useT();

  return (
    <div className="space-y-3 p-6">
      <p className="text-muted-foreground text-sm">{t("admin.rolesHint")}</p>
      <div className="space-y-4">
        {ROLE_KEYS.map((key) =>
          key === "admin" ? (
            <Card key={key}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">{t(ROLE_LABEL_KEYS[key])}</h3>
                  <Badge variant="outline" className="gap-1 text-xs font-normal">
                    <Lock className="size-3" aria-hidden />
                    {t("common.locked")}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-sm">{t("admin.adminRoleLocked")}</p>
              </CardContent>
            </Card>
          ) : (
            <RoleEditor key={key} roleKey={key} initial={matrix[key]} />
          ),
        )}
      </div>
    </div>
  );
}
