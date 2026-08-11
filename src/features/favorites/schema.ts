import { z } from "zod";
import { RELATED_TYPES } from "@/lib/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const toggleFavoriteSchema = z.object({
  entityType: z.enum(RELATED_TYPES),
  entityId: objectId,
  label: z.string().trim().min(1).max(120),
});
