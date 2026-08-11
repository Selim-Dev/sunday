import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import type { SessionUser } from "@/lib/rbac";
import { Favorite } from "@/features/favorites/model/favorite.model";
import type { FavoriteDTO } from "@/features/favorites/types";

export async function listFavorites(user: SessionUser): Promise<FavoriteDTO[]> {
  await connectDb();
  const docs = await Favorite.find({ userId: new Types.ObjectId(user.userId) })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  return docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    return {
      id: raw.id as string,
      entityType: raw.entityType as string,
      entityId: raw.entityId as string,
      label: (raw.label as string) ?? "",
      createdAt: raw.createdAt as string,
    };
  });
}
