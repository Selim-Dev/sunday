import "server-only";
import { connectDb } from "@/lib/db";
import { User } from "@/features/auth/model/user.model";
import type { SessionUser } from "@/lib/rbac";

export type UserOption = { id: string; label: string };

/** Active users available for owner/assignee pickers. */
export async function listUserOptions(_user: SessionUser): Promise<UserOption[]> {
  await connectDb();
  const docs = await User.find({ isActive: true }).select("name").sort({ name: 1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), label: d.name as string }));
}
