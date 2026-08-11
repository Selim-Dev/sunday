import "server-only";
import { connectDb } from "@/lib/db";
import { baseQuery } from "@/server/guard";
import { checkRecordAccess } from "@/server/record-access";
import type { SessionUser } from "@/lib/rbac";
import { stripMentions } from "@/lib/mentions";
import { recordHref } from "@/lib/routes";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import { Note } from "@/features/notes/model/note.model";
import { Activity } from "@/features/activities/model/activity.model";
import { taskVisibleFilter } from "@/features/tasks/api/queries";

export type SearchHit = { id: string; type: string; label: string; sublabel?: string; href: string };

function rx(q: string) {
  return new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

export async function globalSearch(user: SessionUser, q: string): Promise<SearchHit[]> {
  await connectDb();
  if (!q || q.trim().length < 1) return [];
  const r = rx(q.trim());

  const [leadFilter, contactFilter, accountFilter, oppFilter, taskFilter, noteFilter] =
    await Promise.all([
      baseQuery(user, "lead", { $or: [{ name: r }, { companyName: r }, { contactPerson: r }] }),
      baseQuery(user, "contact", { $or: [{ firstName: r }, { lastName: r }, { email: r }] }),
      baseQuery(user, "account", { name: r }),
      baseQuery(user, "opportunity", { name: r }),
      taskVisibleFilter(user).then((f) => ({ isDeleted: false, ...f, title: r })),
      baseQuery(user, "note", { body: r }),
    ]);

  const [leads, contacts, accounts, opps, tasks, notes] = await Promise.all([
    Lead.find(leadFilter).select("name companyName").limit(5).lean(),
    Contact.find(contactFilter).select("firstName lastName email").limit(5).lean(),
    Account.find(accountFilter).select("name industry").limit(5).lean(),
    Opportunity.find(oppFilter).select("name stage").limit(5).lean(),
    Task.find(taskFilter).select("title status").limit(5).lean(),
    Note.find(noteFilter).select("body relatedType relatedId").limit(5).lean(),
  ]);

  const hits: SearchHit[] = [];
  for (const l of leads)
    hits.push({ id: String(l._id), type: "Lead", label: l.name as string, sublabel: l.companyName as string, href: `/leads/${l._id}` });
  for (const c of contacts)
    hits.push({ id: String(c._id), type: "Contact", label: `${c.firstName} ${c.lastName}`, sublabel: c.email as string, href: `/contacts/${c._id}` });
  for (const a of accounts)
    hits.push({ id: String(a._id), type: "Account", label: a.name as string, sublabel: a.industry as string, href: `/accounts/${a._id}` });
  for (const o of opps)
    hits.push({ id: String(o._id), type: "Opportunity", label: o.name as string, sublabel: o.stage as string, href: `/opportunities/${o._id}` });
  for (const tk of tasks)
    hits.push({ id: String(tk._id), type: "Task", label: tk.title as string, sublabel: tk.status as string, href: `/tasks/${tk._id}` });

  // Notes link to their parent record; notes on Activities resolve one level up.
  // Scope by PARENT-record visibility, not the note's author — otherwise a note
  // body leaks for a record the searcher can no longer access.
  for (const n of notes) {
    let type = n.relatedType as string;
    let id = String(n.relatedId);
    if (type === "Activity") {
      const act = await Activity.findById(id).select("relatedType relatedId").lean();
      if (!act) continue;
      type = act.relatedType;
      id = String(act.relatedId);
    }
    const href = recordHref(type, id);
    if (!href) continue;
    if ((await checkRecordAccess(user, type, id)) !== "ok") continue;
    hits.push({
      id: String(n._id),
      type: "Note",
      label: stripMentions(n.body as string).slice(0, 80),
      sublabel: type,
      href,
    });
  }

  return hits;
}
