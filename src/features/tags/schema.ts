import { z } from "zod";
import { TAG_COLORS } from "@/features/tags/constants";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const TAGGABLE_MODULES = ["lead", "contact", "account", "opportunity"] as const;
export type TaggableModule = (typeof TAGGABLE_MODULES)[number];

export const createTagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(40),
  color: z.enum(TAG_COLORS).default("steel"),
});

export const updateTagSchema = z.object({
  id: objectId,
  patch: z.object({
    name: z.string().trim().min(1, "Tag name is required").max(40).optional(),
    color: z.enum(TAG_COLORS).optional(),
  }),
});

export const deleteTagSchema = z.object({ id: objectId });

export const setRecordTagsSchema = z.object({
  module: z.enum(TAGGABLE_MODULES),
  id: objectId,
  tagIds: z.array(objectId).max(20),
});

export const bulkAddTagSchema = z.object({
  module: z.enum(TAGGABLE_MODULES),
  ids: z.array(objectId).min(1).max(500),
  tagId: objectId,
});
