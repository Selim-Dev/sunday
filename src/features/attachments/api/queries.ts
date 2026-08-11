import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { Attachment } from "@/features/attachments/model/attachment.model";
import "@/features/auth/model/user.model";

export type AttachmentDTO = {
  id: string;
  fileName: string;
  fileType: string;
  sizeBytes: number;
  uploadedBy: { id: string; name: string } | null;
  createdAt: string;
};

export async function listAttachments(
  relatedType: string,
  relatedId: string,
): Promise<AttachmentDTO[]> {
  await connectDb();
  if (!Types.ObjectId.isValid(relatedId)) return [];
  const filter: Record<string, unknown> = {
    relatedType,
    relatedId: new Types.ObjectId(relatedId),
    isDeleted: false,
  };
  const docs = await Attachment.find(filter)
    .sort({ createdAt: -1 })
    .populate("uploadedById", "name")
    .lean();

  return docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    return {
      id: raw.id as string,
      fileName: raw.fileName as string,
      fileType: raw.fileType as string,
      sizeBytes: raw.sizeBytes as number,
      uploadedBy: (raw.uploadedById as { id: string; name: string } | null) ?? null,
      createdAt: raw.createdAt as string,
    };
  });
}
