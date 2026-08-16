"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, ChevronDown, Pencil, RotateCcw } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { ReadOnlyBadge } from "@/components/shared/read-only-badge";
import { Can } from "@/components/shared/can";
import { ReassignDialog } from "@/components/shared/reassign-dialog";
import { MergeDialog } from "@/components/shared/merge-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ACCOUNT_STATUSES } from "@/lib/enums";
import { assignAccount, changeAccountStatus, deleteAccount, restoreAccount } from "../api/actions";
import type { AccountDTO } from "../types";

export function AccountDetailActions({ account }: { account: AccountDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  function setStatus(status: (typeof ACCOUNT_STATUSES)[number]) {
    start(async () => {
      const res = await changeAccountStatus({ id: account.id, status });
      if (!res.ok) toast.error(res.error);
      else router.refresh();
    });
  }

  function onArchive() {
    start(async () => {
      const res = await deleteAccount({ id: account.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.archive"));
        router.push("/accounts");
      }
    });
  }

  function onRestore() {
    start(async () => {
      const res = await restoreAccount({ id: account.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.restore"));
        router.refresh();
      }
    });
  }

  // Reached through a share (an @mention): read access only, so every write
  // action below would be rejected server-side.
  if (account.readOnly) return <ReadOnlyBadge />;

  if (account.isDeleted) {
    return (
      <Can do="account.delete">
        <Button disabled={pending} onClick={onRestore}>
          <RotateCcw className="size-4" />
          {t("common.restore")}
        </Button>
      </Can>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Can do="account.edit">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} />}>
            {t("common.status")}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {ACCOUNT_STATUSES.map((s) => (
              <DropdownMenuItem key={s} onClick={() => setStatus(s)} disabled={s === account.status}>
                {t(`status.account.${s}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </Can>
      <Can do="account.edit">
        <Button variant="outline" render={<Link href={`/accounts/${account.id}/edit`} />}>
          <Pencil className="size-4" />
          {t("common.edit")}
        </Button>
      </Can>
      <Can do="account.assign">
        <ReassignDialog
          currentOwnerId={account.ownerId}
          action={(userId) => assignAccount({ id: account.id, ownerId: userId })}
        />
      </Can>
      <Can do="account.delete">
        <MergeDialog module="account" masterId={account.id} optionsEndpoint="/api/accounts/options" />
      </Can>
      <Can do="account.delete">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={t("common.archive")} />}>
            <Archive className="size-4" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.archive")}?</AlertDialogTitle>
              <AlertDialogDescription>
                {account.name} — you can restore it later from the Archived view.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={onArchive}>{t("common.archive")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Can>
    </div>
  );
}
