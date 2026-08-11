import { NextResponse, type NextRequest } from "next/server";
import { connectDb } from "@/lib/db";
import { getSessionUser } from "@/server/session";
import { baseQuery } from "@/server/guard";
import { can } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";
import type { ModuleKey } from "@/config/rbac.config";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import { taskVisibleFilter } from "@/features/tasks/api/queries";

type Cfg = {
  module: ModuleKey;
  model: { find: (f: Record<string, unknown>) => { sort: (s: unknown) => { limit: (n: number) => { lean: () => Promise<Record<string, unknown>[]> } } } };
  columns: string[];
  scoped?: boolean;
};

const ENTITIES: Record<string, Cfg> = {
  leads: { module: "lead", model: Lead as never, columns: ["name", "companyName", "contactPerson", "email", "mobile", "status", "source", "priority", "estimatedValue", "city", "industry", "createdAt"] },
  contacts: { module: "contact", model: Contact as never, columns: ["firstName", "lastName", "email", "mobile", "jobTitle", "department", "contactType", "status", "city", "createdAt"] },
  accounts: { module: "account", model: Account as never, columns: ["name", "status", "industry", "city", "country", "website", "mainEmail", "mainPhone", "createdAt"] },
  opportunities: { module: "opportunity", model: Opportunity as never, columns: ["name", "stage", "estimatedValue", "probability", "expectedCloseDate", "source", "priority", "createdAt"] },
  tasks: { module: "task", model: Task as never, columns: ["title", "status", "dueDate", "priority", "relatedType", "createdAt"] },
};

function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const esc = (v: unknown) => {
    let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
    // Neutralize spreadsheet formula injection: a leading =, +, -, @ or control
    // char makes Excel/Sheets evaluate the cell. Prefix such values with a quote.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map((r) => columns.map((c) => esc(r[c])).join(","))].join("\n");
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ entity: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { entity } = await params;
  const cfg = ENTITIES[entity];
  if (!cfg) return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  if (!can(user.permissions, cfg.module, "export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDb();
  // Tasks scope on assignedToId/ownerId (not ownerId alone), so reuse the task
  // read-path filter rather than baseQuery — otherwise export leaks every task.
  const filter = entity === "tasks"
    ? { isDeleted: false, ...(await taskVisibleFilter(user)) }
    : await baseQuery(user, cfg.module, {});
  const rows = await cfg.model.find(filter).sort({ updatedAt: -1 }).limit(5000).lean();
  const csv = toCsv(rows, cfg.columns);

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "export",
    entityType: entity,
    entityName: `${rows.length} ${entity}`,
  });

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${entity}-export.csv"`,
    },
  });
}
