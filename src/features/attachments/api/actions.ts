"use server";

import { z } from "zod";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { checkRecordAccess } from "@/server/record-access";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { Attachment } from "@/features/attachments/model/attachment.model";

const deleteAttachmentSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id"),
});

export const deleteAttachment = action(deleteAttachmentSchema, async ({ input, user }) => {
  // Guard the module permission before any lookup so a forbidden caller can't use
  // the 404-vs-other-error difference as an existence oracle.
  await guard(user, "attachment", "delete");
  const att = await Attachment.findById(input.id);
  if (!att || att.isDeleted) throw new NotFoundError();
  // Authorize against the parent record so a user can't delete attachments on
  // records outside their access scope.
  if ((await checkRecordAccess(user, att.relatedType, String(att.relatedId))) !== "ok") {
    throw new ForbiddenError();
  }
  att.isDeleted = true;
  await att.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "fileDelete",
    entityType: "Attachment",
    entityId: input.id,
    entityName: att.fileName,
  });
  return { id: input.id };
});
