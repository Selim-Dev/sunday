import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { listTasks } from "@/features/tasks/api/queries";
import type { TaskBucket } from "@/features/tasks/types";

const BUCKETS: TaskBucket[] = ["mine", "team", "dueToday", "overdue", "completed", "archived"];

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const bucketParam = sp.get("bucket") as TaskBucket | null;
  const bucket = bucketParam && BUCKETS.includes(bucketParam) ? bucketParam : "mine";

  const result = await listTasks(user, {
    bucket,
    page: Number(sp.get("page") ?? 1),
    pageSize: Number(sp.get("pageSize") ?? 40),
    q: sp.get("q") ?? undefined,
    sort: sp.get("sort") ?? undefined,
  });
  return NextResponse.json(result);
}
