import type { Priority, TaskStatus } from "@/lib/enums";

export type Ref = { id: string; name: string } | null;

export type TaskDTO = {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string;
  priority?: Priority;
  description?: string;
  assignedTo: Ref;
  assignedToId: string;
  relatedType?: string;
  relatedId?: string;
  relatedName?: string;
  completedAt?: string;
  /** Visible through a share (an @mention) but outside the caller's write scope. */
  readOnly?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TaskListResult = { rows: TaskDTO[]; total: number };
export type TaskBucket = "mine" | "team" | "dueToday" | "overdue" | "completed" | "archived";
