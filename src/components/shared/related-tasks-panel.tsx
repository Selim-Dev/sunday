"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useSessionUser } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { isOverdue } from "@/lib/format";
import { createTask, completeTask } from "@/features/tasks/api/actions";
import type { TaskDTO } from "@/features/tasks/types";
import { StatusBadge } from "@/components/shared/status-badge";
import { RemoteSelect } from "@/components/shared/remote-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type RelatedType = "Lead" | "Contact" | "Account" | "Opportunity";

export function RelatedTasksPanel({
  relatedType,
  relatedId,
  tasks,
}: {
  relatedType: RelatedType;
  relatedId: string;
  tasks: TaskDTO[];
}) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const user = useSessionUser();
  const assigneeId = useId();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(new Date().toISOString().slice(0, 10));
  // Defaults to the person adding it — most quick tasks are their own follow-up.
  const [assignee, setAssignee] = useState(user.userId);
  const [pending, start] = useTransition();

  function add() {
    if (!title.trim()) return;
    start(async () => {
      const res = await createTask({
        title,
        assignedToId: assignee,
        dueDate: due,
        status: "notStarted",
        relatedType,
        relatedId,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setTitle("");
      setAssignee(user.userId);
      setAdding(false);
      router.refresh();
    });
  }

  function complete(id: string) {
    start(async () => {
      const res = await completeTask({ id });
      if (!res.ok) toast.error(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {tasks.map((task) => {
          const done = task.status === "completed";
          return (
            <li key={task.id} className="flex items-center gap-2">
              <button
                onClick={() => complete(task.id)}
                disabled={done || pending}
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  done
                    ? "bg-success border-success text-success-foreground"
                    : "border-line-strong hover:border-success hover:bg-hover",
                )}
                aria-label={t("common.completed")}
              >
                {done && <Check className="size-3" />}
              </button>
              <span className={cn("flex-1 truncate text-sm", done && "text-muted-foreground line-through")}>
                {task.title}
              </span>
              {/* Only when it's someone else's — tagging every row with your own
                  name would be noise on the common case. */}
              {task.assignedTo && task.assignedToId !== user.userId && (
                <span className="text-muted-foreground max-w-24 shrink-0 truncate text-[11px]">
                  {task.assignedTo.name}
                </span>
              )}
              <span
                className={cn(
                  "font-mono text-[11px]",
                  !done && isOverdue(task.dueDate) ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {fmt.date(task.dueDate)}
              </span>
              {done && <StatusBadge entity="task" value="completed" />}
            </li>
          );
        })}
        {tasks.length === 0 && !adding && (
          <li className="text-muted-foreground py-1 text-sm">{t("common.noResults")}</li>
        )}
      </ul>

      {adding ? (
        <div className="space-y-2 pt-1">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`${t("common.add")} ${t("common.tasks").toLowerCase()}…`}
            autoFocus
          />
          <div className="flex flex-wrap items-center gap-2">
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="h-8 w-auto" />
            <label htmlFor={assigneeId} className="sr-only">
              {t("common.assignee")}
            </label>
            <RemoteSelect
              endpoint="/api/users/options"
              value={assignee}
              // A cleared selection falls back to the current user rather than
              // leaving the task unassigned — createTask requires an assignee.
              onChange={(v) => setAssignee(v ?? user.userId)}
              triggerId={assigneeId}
              triggerClassName="h-8 w-40"
            />
            <Button size="sm" onClick={add} disabled={pending || !title.trim()}>
              {t("common.add")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="w-full" onClick={() => setAdding(true)}>
          <Plus className="size-4" />
          {t("common.add")} {t("common.tasks").toLowerCase()}
        </Button>
      )}
    </div>
  );
}
