"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MoreHorizontal, Plus, KeyRound } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { ROLE_KEYS, ROLE_LABEL_KEYS, type RoleKey } from "@/config/rbac.config";
import { useFormat } from "@/components/providers/format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createUser, resetUserPassword, setUserActive, updateUser } from "../api/actions";
import type { AdminUserDTO } from "../api/queries";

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
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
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
  );
}

function UserDialog({ user, onDone }: { user?: AdminUserDTO; onDone: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleKey>(user?.roleKey ?? "salesUser");
  const [title, setTitle] = useState(user?.title ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isEdit = Boolean(user);

  function submit() {
    setFormError(null);
    start(async () => {
      const res = isEdit
        ? await updateUser({ id: user!.id, patch: { name, roleKey: role, title } })
        : await createUser({ name, email, password, roleKey: role, title });
      if (!res.ok) {
        setFormError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(isEdit ? t("users.updated") : t("users.created"));
      setOpen(false);
      onDone();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          isEdit ? (
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>{t("common.edit")}</DropdownMenuItem>
          ) : (
            <Button />
          )
        }
      >
        {!isEdit && (
          <>
            <Plus className="size-4" />
            {t("common.create")}
          </>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{isEdit ? t("users.editUser") : t("users.newUser")}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {formError && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-xs"
            >
              {formError}
            </p>
          )}
          <Field label={t("common.name")}>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </Field>
          {!isEdit && (
            <>
              <Field label={t("auth.email")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
              </Field>
              <Field label={t("auth.password")}>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
            </>
          )}
          <Field label={t("nav.roles")}>
            <Select value={role} onValueChange={(v) => v && setRole(v as RoleKey)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_KEYS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {t(ROLE_LABEL_KEYS[r])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("users.title")}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onDone }: { user: AdminUserDTO; onDone: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setFormError(null);
    start(async () => {
      const res = await resetUserPassword({ id: user.id, password });
      if (!res.ok) {
        setFormError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(t("users.passwordReset"));
      setOpen(false);
      setPassword("");
      onDone();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <KeyRound className="size-4" />
            {t("users.resetPassword")}
          </DropdownMenuItem>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">
            {t("users.resetPasswordFor").replace("{name}", user.name)}
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {formError && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-xs"
            >
              {formError}
            </p>
          )}
          <Field label={t("users.newPassword")}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={pending || !password}>
              {pending ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminUsers({ users }: { users: AdminUserDTO[] }) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const refresh = () => router.refresh();

  function toggleActive(u: AdminUserDTO) {
    const next = !u.isActive;
    void setUserActive({ id: u.id, isActive: next }).then((res) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(next ? t("users.activate") : t("users.deactivate"));
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex justify-end">
        <UserDialog onDone={refresh} />
      </div>
      <div className="border-border bg-card overflow-hidden rounded-md border shadow-sm">
        {users.length === 0 ? (
          <EmptyState
            title={t("users.emptyTitle")}
            description={t("users.emptyDescription")}
            action={<UserDialog onDone={refresh} />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-[11px] uppercase">{t("common.name")}</TableHead>
                <TableHead className="text-muted-foreground text-[11px] uppercase">{t("nav.roles")}</TableHead>
                <TableHead className="text-muted-foreground text-[11px] uppercase">{t("users.active")}</TableHead>
                <TableHead className="text-muted-foreground text-[11px] uppercase">{t("users.lastLogin")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} className="hover:bg-hover">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{u.name}</span>
                      <span className="text-muted-foreground text-xs">{u.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {t(ROLE_LABEL_KEYS[u.roleKey])}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={u.isActive}
                      onCheckedChange={() => toggleActive(u)}
                      aria-label={(u.isActive ? t("users.activeAria") : t("users.inactiveAria")).replace(
                        "{name}",
                        u.name,
                      )}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular text-xs">
                    {u.lastLoginAt ? fmt.relative(u.lastLoginAt) : "—"}
                  </TableCell>
                  <TableCell className="text-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("common.actions")} />}>
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <UserDialog user={u} onDone={refresh} />
                        <ResetPasswordDialog user={u} onDone={refresh} />
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
