import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { getSessionUser } from "@/server/session";
import { canViewRecord } from "@/server/record-access";
import { readUpload } from "@/lib/uploads";
import { Attachment } from "@/features/attachments/model/attachment.model";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await connectDb();
  const att = await Attachment.findById(id).lean();
  if (!att || att.isDeleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Files are only served to users who can view the parent record — every
  // denial is a 404 so attachment ids never leak record existence.
  if (!(await canViewRecord(user, att.relatedType, String(att.relatedId)))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const buffer = await readUpload(att.storageKey);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": att.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(att.fileName)}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }
}
