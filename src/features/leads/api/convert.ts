"use server";

import mongoose, { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { assertApproved } from "@/server/approval-gate";
import { ActionError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { Lead } from "@/features/leads/model/lead.model";
import { Account } from "@/features/accounts/model/account.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { convertLeadSchema } from "@/features/leads/schema";

export const convertLead = action(convertLeadSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead || lead.isDeleted) throw new NotFoundError();

  await guard(user, "lead", "edit", lead);
  await guard(user, "account", "create");
  await guard(user, "contact", "create");
  if (input.opportunity.create) await guard(user, "opportunity", "create");

  await assertApproved(user, {
    kind: "leadConversion",
    recordId: input.id,
    ownerId: lead.ownerId,
  });

  const owner = new Types.ObjectId(user.userId);
  let accountId: Types.ObjectId;
  let contactId: Types.ObjectId;
  let opportunityId: Types.ObjectId | undefined;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // Account
      if (input.account.mode === "link" && input.account.existingId) {
        accountId = new Types.ObjectId(input.account.existingId);
      } else {
        const [account] = await Account.create(
          [
            {
              name: input.account.name || lead.companyName,
              status: "prospect",
              industry: lead.industry,
              city: lead.city,
              country: lead.country,
              ownerId: owner,
              createdById: owner,
              updatedById: owner,
            },
          ],
          { session },
        );
        accountId = account._id as Types.ObjectId;
      }

      // Contact
      if (input.contact.mode === "link" && input.contact.existingId) {
        contactId = new Types.ObjectId(input.contact.existingId);
      } else {
        const parts = (lead.contactPerson || "").trim().split(/\s+/);
        const firstName = input.contact.firstName || parts[0] || lead.contactPerson || "Contact";
        const lastName = input.contact.lastName || parts.slice(1).join(" ") || firstName;
        const [contact] = await Contact.create(
          [
            {
              firstName,
              lastName,
              email: lead.email || undefined,
              mobile: lead.mobile || undefined,
              accountId,
              jobTitle: lead.jobTitle,
              status: "active",
              ownerId: owner,
              createdById: owner,
              updatedById: owner,
            },
          ],
          { session },
        );
        contactId = contact._id as Types.ObjectId;
      }

      // Opportunity (optional)
      if (input.opportunity.create) {
        const closeDate = input.opportunity.expectedCloseDate
          ? new Date(input.opportunity.expectedCloseDate)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        const [opp] = await Opportunity.create(
          [
            {
              name: input.opportunity.name || `${lead.companyName} — Opportunity`,
              accountId,
              stage: "newOpportunity",
              estimatedValue: input.opportunity.estimatedValue ?? lead.estimatedValue ?? 0,
              expectedCloseDate: closeDate,
              relatedContactId: contactId,
              source: "lead",
              ownerId: owner,
              createdById: owner,
              updatedById: owner,
            },
          ],
          { session },
        );
        opportunityId = opp._id as Types.ObjectId;
      }

      // Convert lead (retained)
      lead.status = "converted";
      lead.convertedAt = new Date();
      lead.convertedById = owner;
      lead.convertedAccountId = accountId;
      lead.convertedContactId = contactId;
      lead.convertedOpportunityId = opportunityId;
      lead.updatedById = owner;
      await lead.save({ session });
    });
  } catch (err) {
    console.error("[convertLead] transaction failed", err);
    throw new ActionError("Conversion failed. No records were created.");
  } finally {
    await session.endSession();
  }

  const ids = {
    accountId: String(accountId!),
    contactId: String(contactId!),
    opportunityId: opportunityId ? String(opportunityId) : undefined,
  };

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "conversion",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
    after: ids,
  });
  await writeTimeline({
    type: "conversion",
    relatedType: "Lead",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: ids,
  });

  revalidatePath("/leads");
  revalidatePath(`/leads/${input.id}`);
  return ids;
});
