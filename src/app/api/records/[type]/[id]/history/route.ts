import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { getSessionUser } from "@/server/session";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { SEGMENT_TO_ENTITY } from "@/features/audit/constants";
import { listRecordHistory } from "@/features/audit/api/record-history";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type, id } = await params;
  const entityType = SEGMENT_TO_ENTITY[type];
  if (!entityType || !Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const sp = req.nextUrl.searchParams;
  const limit = Number(sp.get("limit") ?? 20);
  const before = sp.get("before") ?? undefined;

  try {
    const result = await listRecordHistory(user, entityType, id, {
      limit: Number.isFinite(limit) ? limit : 20,
      before,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    throw err;
  }
}
