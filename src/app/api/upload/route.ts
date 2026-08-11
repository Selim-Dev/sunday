import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { getSessionUser } from "@/server/session";
import { guard } from "@/server/guard";
import { checkRecordAccess } from "@/server/record-access";
import { validateUpload, saveUpload, deleteUpload } from "@/lib/uploads";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { RELATED_TYPES, type RelatedType } from "@/lib/model";
import { Attachment } from "@/features/attachments/model/attachment.model";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await guard(user, "attachment", "create");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const relatedType = String(form.get("relatedType") ?? "");
  const relatedId = String(form.get("relatedId") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  // Validate relatedType against the model enum up front so we never persist a
  // blob for an invalid target (which would fail the Mongoose enum and orphan it).
  if (!(RELATED_TYPES as readonly string[]).includes(relatedType) || !Types.ObjectId.isValid(relatedId)) {
    return NextResponse.json({ error: "Invalid target record" }, { status: 400 });
  }

  const check = validateUpload(file.name, file.size);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  await connectDb();

  // Authorize against the *target record*, not just the attachment module — otherwise
  // any user with attachment.create could attach files to records outside their scope.
  const access = await checkRecordAccess(user, relatedType, relatedId);
  if (access !== "ok") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storageKey = await saveUpload(buffer, file.name);

  let att;
  try {
    att = await Attachment.create({
      fileName: file.name,
      fileType: check.fileType,
      mimeType: file.type,
      sizeBytes: file.size,
      storageKey,
      relatedType,
      relatedId: new Types.ObjectId(relatedId),
      uploadedById: new Types.ObjectId(user.userId),
    } as Record<string, unknown>);
  } catch (err) {
    // Roll back the stored blob so a failed DB write doesn't leave an orphan.
    await deleteUpload(storageKey).catch(() => {});
    throw err;
  }

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "fileUpload",
    entityType: "Attachment",
    entityId: String(att._id),
    entityName: file.name,
  });

  if ((RELATED_TYPES as readonly string[]).includes(relatedType)) {
    await writeTimeline({
      type: "attachmentAdded",
      relatedType: relatedType as RelatedType,
      relatedId,
      actorId: user.userId,
      isSystem: true,
      subject: file.name,
    });
  }

  return NextResponse.json({ ok: true, id: String(att._id) });
}
