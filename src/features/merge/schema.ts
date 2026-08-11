import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const mergeRecordsSchema = z
  .object({
    module: z.enum(["contact", "account"]),
    masterId: objectId,
    duplicateId: objectId,
  })
  .refine((d) => d.masterId !== d.duplicateId, {
    message: "Choose a different record to merge",
    path: ["duplicateId"],
  });

export type MergeModule = "contact" | "account";
