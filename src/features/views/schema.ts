import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createSavedViewSchema = z.object({
  module: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1, "Name is required").max(60),
  query: z.string().max(2000).default(""),
});

export const renameSavedViewSchema = z.object({
  id: objectId,
  name: z.string().trim().min(1, "Name is required").max(60),
});

export const setSavedViewSharedSchema = z.object({ id: objectId, isShared: z.boolean() });

export const setSavedViewDefaultSchema = z.object({ id: objectId, isDefault: z.boolean() });

export const deleteSavedViewSchema = z.object({ id: objectId });
