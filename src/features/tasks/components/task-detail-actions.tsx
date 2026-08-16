"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { ReadOnlyBadge } from "@/components/shared/read-only-badge";
import { Can } from "@/components/shared/can";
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
import { TASK_STATUSES } from "@/lib/enums";
import { changeTaskStatus, completeTask, deleteTask } from "../api/actions";
import type { TaskDTO } from "../types";

export function TaskDetailActions({ task }: { task: TaskDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const done = task.status === "completed";

  function setStatus(status: (typeof TASK_STATUSES)[number]) {
    start(async () => {
      const res = await changeTaskStatus({ id: task.id, status });
      if (!res.ok) toast.error(res.error);
      else router.refresh();
    });
  }
  function complete() {
    start(async () => {
      const res = await completeTask({ id: task.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("status.task.completed"));
        router.refresh();
      }
    });
  }
  function onDelete() {
    start(async () => {
      const res = await deleteTask({ id: task.id });
      if (!res.ok) toast.error(res.error);
      else router.push("/tasks");
    });
  }

  // Reached through a share (an @mention): read access only, so every write
  // action below would be rejected server-side.
  if (task.readOnly) return <ReadOnlyBadge />;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Can do="task.edit">
        {!done && (
          <Button disabled={pending} onClick={complete}>
            <Check className="size-4" />
            {t("status.task.completed")}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} />}>
            {t("common.status")}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {TASK_STATUSES.map((s) => (
              <DropdownMenuItem key={s} onClick={() => setStatus(s)} disabled={s === task.status}>
                {t(`status.task.${s}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" render={<Link href={`/tasks/${task.id}/edit`} />}>
          <Pencil className="size-4" />
          {t("common.edit")}
        </Button>
      </Can>
      <Can do="task.delete">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={t("common.delete")} />}>
            <Trash2 className="size-4" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.delete")}?</AlertDialogTitle>
              <AlertDialogDescription>{task.title}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onDelete} disabled={pending}>
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Can>
    </div>
  );
}
