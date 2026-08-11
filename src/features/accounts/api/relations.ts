import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { Contact } from "@/features/contacts/model/contact.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Lead } from "@/features/leads/model/lead.model";

export type AccountRelations = {
  contacts: { id: string; name: string; contactType?: string; email?: string }[];
  opportunities: { id: string; name: string; stage: string; estimatedValue?: number }[];
  leads: { id: string; name: string; status: string }[];
};

const EMPTY: AccountRelations = { contacts: [], opportunities: [], leads: [] };

export async function getAccountRelations(accountId: string): Promise<AccountRelations> {
  await connectDb();
  if (!Types.ObjectId.isValid(accountId)) return EMPTY;
  const oid = new Types.ObjectId(accountId);

  const [contacts, opportunities, leads] = await Promise.all([
    Contact.find({ accountId: oid, isDeleted: false })
      .select("firstName lastName contactType email")
      .limit(50)
      .lean(),
    Opportunity.find({ accountId: oid, isDeleted: false })
      .select("name stage estimatedValue")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
    Lead.find({ convertedAccountId: oid, isDeleted: false }).select("name status").limit(50).lean(),
  ]);

  return {
    contacts: contacts.map((c) => ({
      id: String(c._id),
      name: `${c.firstName} ${c.lastName}`,
      contactType: c.contactType ?? undefined,
      email: c.email ?? undefined,
    })),
    opportunities: opportunities.map((o) => ({
      id: String(o._id),
      name: o.name,
      stage: o.stage,
      estimatedValue: o.estimatedValue,
    })),
    leads: leads.map((l) => ({ id: String(l._id), name: l.name, status: l.status })),
  };
}
