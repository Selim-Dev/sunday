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
import { CONTACT_STATUSES } from "@/lib/enums";
import { assignContact, changeContactStatus, deleteContact, restoreContact } from "../api/actions";
import type { ContactDTO } from "../types";

export function ContactDetailActions({ contact }: { contact: ContactDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  function setStatus(status: (typeof CONTACT_STATUSES)[number]) {
    start(async () => {
      const res = await changeContactStatus({ id: contact.id, status });
      if (!res.ok) toast.error(res.error);
      else router.refresh();
    });
  }

  function onArchive() {
    start(async () => {
      const res = await deleteContact({ id: contact.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.archive"));
        router.push("/contacts");
      }
    });
  }

  function onRestore() {
    start(async () => {
      const res = await restoreContact({ id: contact.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.restore"));
        router.refresh();
      }
    });
  }

  // Reached through a share (an @mention): read access only, so every write
  // action below would be rejected server-side.
  if (contact.readOnly) return <ReadOnlyBadge />;

  if (contact.isDeleted) {
    return (
      <Can do="contact.delete">
        <Button disabled={pending} onClick={onRestore}>
          <RotateCcw className="size-4" />
          {t("common.restore")}
        </Button>
      </Can>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Can do="contact.edit">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} />}>
            {t("common.status")}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {CONTACT_STATUSES.map((s) => (
              <DropdownMenuItem key={s} onClick={() => setStatus(s)} disabled={s === contact.status}>
                {t(`status.contact.${s}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </Can>
      <Can do="contact.edit">
        <Button variant="outline" render={<Link href={`/contacts/${contact.id}/edit`} />}>
          <Pencil className="size-4" />
          {t("common.edit")}
        </Button>
      </Can>
      <Can do="contact.assign">
        <ReassignDialog
          currentOwnerId={contact.ownerId}
          action={(userId) => assignContact({ id: contact.id, ownerId: userId })}
        />
      </Can>
      <Can do="contact.delete">
        <MergeDialog module="contact" masterId={contact.id} optionsEndpoint="/api/contacts/options" />
      </Can>
      <Can do="contact.delete">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={t("common.archive")} />}>
            <Archive className="size-4" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.archive")}?</AlertDialogTitle>
              <AlertDialogDescription>
                {contact.fullName} — you can restore it later from the Archived view.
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
