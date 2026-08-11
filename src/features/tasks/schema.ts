import { z } from "zod";
import { PRIORITIES, RELATED_TYPES, TASK_STATUSES } from "@/lib/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const fields = {
  title: z.string().trim().min(1, "Task title is required"),
  assignedToId: objectId,
  dueDate: z.string().min(1, "Due date is required"),
  status: z.enum(TASK_STATUSES).default("notStarted"),
  priority: z.enum(PRIORITIES).optional(),
  description: z.string().trim().optional(),
  relatedType: z.enum(RELATED_TYPES).optional(),
  relatedId: objectId.optional(),
};

export const createTaskSchema = z.object(fields);
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  id: objectId,
  patch: z.object(fields).partial(),
});

export const changeTaskStatusSchema = z.object({
  id: objectId,
  status: z.enum(TASK_STATUSES),
});

export const completeTaskSchema = z.object({ id: objectId });
export const deleteTaskSchema = z.object({ id: objectId });

export const bulkTaskSchema = z.object({
  ids: z.array(objectId).min(1).max(500),
  action: z.enum(["status", "owner", "archive"]),
  status: z.enum(TASK_STATUSES).optional(),
  ownerId: objectId.optional(),
});
