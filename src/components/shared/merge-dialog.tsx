"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GitMerge } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { RemoteSelect } from "@/components/shared/remote-select";
import { mergeRecords } from "@/features/merge/api/actions";
import type { MergeModule } from "@/features/merge/schema";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Merge another (duplicate) record INTO this one (the master). Child references move
 * to the master and the duplicate is archived. Used on Contact / Account detail pages.
 */
export function MergeDialog({
  module,
  masterId,
  optionsEndpoint,
}: {
  module: MergeModule;
  masterId: string;
  optionsEndpoint: string;
}) {
  const t = useT();
  const router = useRouter();
  const fieldId = React.useId();
  const [open, setOpen] = useState(false);
  const [duplicateId, setDuplicateId] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run() {
    if (!duplicateId) return;
    setError(null);
    start(async () => {
      const res = await mergeRecords({ module, masterId, duplicateId });
      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success(t("merge.success"));
      setOpen(false);
      setDuplicateId(undefined);
      router.refresh();
    });
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setDuplicateId(undefined);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        <GitMerge className="size-4" />
        {t("merge.merge")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("merge.title")}</DialogTitle>
          <DialogDescription>{t("merge.description")}</DialogDescription>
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
          <Label htmlFor={fieldId}>{t("merge.pick")}</Label>
          <RemoteSelect
            triggerId={fieldId}
            endpoint={optionsEndpoint}
            value={duplicateId}
            onChange={setDuplicateId}
            placeholder={t("merge.pick")}
          />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("common.cancel")}
          </DialogClose>
          <Button onClick={run} disabled={!duplicateId || pending}>
            <GitMerge className="size-4" />
            {pending ? t("common.saving") : t("merge.merge")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
