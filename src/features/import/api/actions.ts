"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { writeAudit } from "@/lib/audit";
import type { ModuleKey } from "@/config/rbac.config";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";

const importSchema = z.object({
  module: z.enum(["lead", "contact", "account"]),
  rows: z.array(z.record(z.string(), z.string())).max(2000),
});

export type ImportSummary = {
  total: number;
  imported: number;
  duplicates: number;
  failed: number;
  errors: { row: number; message: string }[];
};

function str(v: unknown) {
  const s = typeof v === "string" ? v.trim() : "";
  return s || undefined;
}

// Capitalized model names so import audit entries match the entityType filter used
// by every other action (which writes "Lead"/"Contact"/"Account", not lowercase).
const ENTITY_TYPE = { lead: "Lead", contact: "Contact", account: "Account" } as const;

export const importRecords = action(importSchema, async ({ input, user }) => {
  await guard(user, input.module as ModuleKey, "import");
  const owner = new Types.ObjectId(user.userId);
  const summary: ImportSummary = { total: input.rows.length, imported: 0, duplicates: 0, failed: 0, errors: [] };
  const toInsert: Record<string, unknown>[] = [];
  // Dedup keys already staged from THIS file — the DB `exists` checks below can't
  // catch two identical rows in the same upload (neither exists yet at scan time).
  const seen = new Set<string>();
  const seenBefore = (...keys: string[]) => {
    if (keys.some((k) => seen.has(k))) return true;
    keys.forEach((k) => seen.add(k));
    return false;
  };

  for (let i = 0; i < input.rows.length; i++) {
    const r = input.rows[i];
    try {
      if (input.module === "lead") {
        const name = str(r.name);
        const companyName = str(r.companyName);
        const contactPerson = str(r.contactPerson) ?? name;
        const email = str(r.email);
        const mobile = str(r.mobile);
        if (!name || !companyName) throw new Error("Missing lead name or company");
        if (!email && !mobile) throw new Error("Email or mobile required");
        const leadDup: Record<string, unknown>[] = [];
        if (email) leadDup.push({ email });
        if (mobile) leadDup.push({ mobile });
        if (leadDup.length && (await Lead.exists({ $or: leadDup, isDeleted: false }))) {
          summary.duplicates++;
          continue;
        }
        const leadKeys = [
          ...(email ? [`email:${email.toLowerCase()}`] : []),
          ...(mobile ? [`mobile:${mobile}`] : []),
        ];
        if (seenBefore(...leadKeys)) {
          summary.duplicates++;
          continue;
        }
        toInsert.push({
          name, companyName, contactPerson, email, mobile,
          status: "new", source: str(r.source) ?? "other",
          city: str(r.city), industry: str(r.industry),
          ownerId: owner, createdById: owner, updatedById: owner,
        });
      } else if (input.module === "contact") {
        const firstName = str(r.firstName);
        const lastName = str(r.lastName);
        const email = str(r.email);
        const mobile = str(r.mobile);
        if (!firstName || !lastName) throw new Error("Missing first or last name");
        if (!email && !mobile) throw new Error("Email or mobile required");
        const contactDup: Record<string, unknown>[] = [];
        if (email) contactDup.push({ email });
        if (mobile) contactDup.push({ mobile });
        if (contactDup.length && (await Contact.exists({ $or: contactDup, isDeleted: false }))) {
          summary.duplicates++;
          continue;
        }
        const contactKeys = [
          ...(email ? [`email:${email.toLowerCase()}`] : []),
          ...(mobile ? [`mobile:${mobile}`] : []),
        ];
        if (seenBefore(...contactKeys)) {
          summary.duplicates++;
          continue;
        }
        toInsert.push({
          firstName, lastName, email, mobile,
          jobTitle: str(r.jobTitle), city: str(r.city), status: "active",
          ownerId: owner, createdById: owner, updatedById: owner,
        });
      } else {
        const name = str(r.name);
        if (!name) throw new Error("Missing account name");
        if (await Account.exists({ name, isDeleted: false })) {
          summary.duplicates++;
          continue;
        }
        if (seenBefore(`name:${name.toLowerCase()}`)) {
          summary.duplicates++;
          continue;
        }
        toInsert.push({
          name, status: "prospect", industry: str(r.industry), city: str(r.city),
          country: str(r.country), website: str(r.website),
          ownerId: owner, createdById: owner, updatedById: owner,
        });
      }
    } catch (e) {
      summary.failed++;
      summary.errors.push({ row: i + 1, message: e instanceof Error ? e.message : "Invalid row" });
    }
  }

  if (toInsert.length) {
    const Model = (input.module === "lead" ? Lead : input.module === "contact" ? Contact : Account) as typeof Lead;
    const inserted = await Model.insertMany(toInsert as never, { ordered: false });
    summary.imported = inserted.length;
  }

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "import",
    entityType: ENTITY_TYPE[input.module],
    entityName: `${summary.imported} imported`,
    after: { imported: summary.imported, duplicates: summary.duplicates, failed: summary.failed },
  });

  return summary;
});
