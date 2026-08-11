import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";

export type ContactRelations = {
  opportunities: { id: string; name: string; stage: string; estimatedValue?: number }[];
};

export async function getContactRelations(contactId: string): Promise<ContactRelations> {
  await connectDb();
  if (!Types.ObjectId.isValid(contactId)) return { opportunities: [] };
  const opps = await Opportunity.find({
    relatedContactId: new Types.ObjectId(contactId),
    isDeleted: false,
  })
    .select("name stage estimatedValue")
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();
  return {
    opportunities: opps.map((o) => ({
      id: String(o._id),
      name: o.name,
      stage: o.stage,
      estimatedValue: o.estimatedValue,
    })),
  };
}
