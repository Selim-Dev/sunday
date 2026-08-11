import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { FILE_TYPES } from "@/lib/enums";

const ATTACHMENT_RELATED_TYPES = [
  "Lead",
  "Contact",
  "Account",
  "Opportunity",
  "Task",
  "Activity",
  "Note",
  "Approval",
] as const;

const attachmentSchema = new Schema(
  {
    fileName: { type: String, required: true },
    fileType: { type: String, enum: FILE_TYPES, required: true },
    mimeType: String,
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, required: true },
    relatedType: { type: String, enum: ATTACHMENT_RELATED_TYPES, required: true },
    relatedId: { type: Schema.Types.ObjectId, refPath: "relatedType", required: true, index: true },
    uploadedById: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

attachmentSchema.index({ relatedType: 1, relatedId: 1, createdAt: -1 });

export type AttachmentDoc = InferSchemaType<typeof attachmentSchema>;

export const Attachment: Model<AttachmentDoc> =
  (models.Attachment as Model<AttachmentDoc>) ??
  model<AttachmentDoc>("Attachment", attachmentSchema);
