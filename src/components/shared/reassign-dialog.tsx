"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserCog } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import type { ActionResult } from "@/lib/errors";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

/** Self-contained "reassign owner" dialog: pick a user → run the assign action → toast + refresh. */
export function ReassignDialog({
  currentOwnerId,
  action,
}: {
  currentOwnerId?: string;
  action: (userId: string) => Promise<ActionResult<unknown>>;
}) {
  const t = useT();
  const router = useRouter();
  const fieldId = React.useId();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<string | undefined>(currentOwnerId);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    if (!userId) return;
    setError(null);
    start(async () => {
      const res = await action(userId);
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(t("common.reassign"));
      setOpen(false);
      router.refresh();
    });
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setUserId(currentOwnerId);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>
        <UserCog className="size-4" />
        {t("common.reassign")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">{t("common.reassign")}</DialogTitle>
        </DialogHeader>
        {error && (
          <p
            role="alert"
            className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-xs"
          >
            {error}
          </p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor={fieldId}>{t("common.owner")}</Label>
          <RemoteSelect
            triggerId={fieldId}
            endpoint="/api/users/options"
            value={userId}
            onChange={setUserId}
            placeholder={t("common.owner")}
          />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("common.cancel")}
          </DialogClose>
          <Button onClick={submit} disabled={pending || !userId}>
            {pending ? t("common.saving") : t("common.assign")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
