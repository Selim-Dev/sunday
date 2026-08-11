import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { SavedView } from "@/features/views/model/saved-view.model";
import type { SessionUser } from "@/lib/rbac";

export type SavedViewDTO = {
  id: string;
  module: string;
  name: string;
  query: string;
  isMine: boolean;
  isShared: boolean;
  isDefault: boolean;
  ownerName: string | null;
};

export async function listSavedViews(user: SessionUser, module: string): Promise<SavedViewDTO[]> {
  await connectDb();
  const docs = await SavedView.find({
    module,
    $or: [{ userId: new Types.ObjectId(user.userId) }, { isShared: true }],
  })
    .sort({ name: 1 })
    .populate("userId", "name")
    .lean();
  return docs.map((d) => {
    const config = (d.config as { query?: string } | undefined) ?? {};
    const owner = d.userId as unknown as { _id: unknown; name?: string } | null;
    return {
      id: String(d._id),
      module: d.module as string,
      name: d.name as string,
      query: config.query ?? "",
      isMine: String(owner?._id ?? "") === user.userId,
      isShared: Boolean(d.isShared),
      isDefault: Boolean(d.isDefault),
      ownerName: owner?.name ?? null,
    };
  });
}
