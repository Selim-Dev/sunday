import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import {
  endOfMonth,
  endOfQuarter,
  endOfYear,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from "date-fns";
import { connectDb } from "@/lib/db";
import { ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/config/rbac.config";
import {
  ACCOUNT_STATUSES,
  CONTACT_TYPES,
  INFLUENCE_LEVELS,
  LEAD_SOURCES,
  OPPORTUNITY_SOURCES,
  PRIORITIES,
  RELATIONSHIP_STRENGTHS,
} from "@/lib/enums";
import { Role } from "@/features/auth/model/role.model";
import { User } from "@/features/auth/model/user.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Account } from "@/features/accounts/model/account.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Activity } from "@/features/activities/model/activity.model";
import { Note } from "@/features/notes/model/note.model";
import { Task } from "@/features/tasks/model/task.model";
import { Tag } from "@/features/tags/model/tag.model";
import { Approval } from "@/features/approvals/model/approval.model";
import { Notification } from "@/features/notifications/model/notification.model";
import { AutomationRule } from "@/features/automations/model/automation-rule.model";
import { SavedView } from "@/features/views/model/saved-view.model";
import { Goal } from "@/features/goals/model/goal.model";
import { AuditLog } from "@/features/audit/model/audit-log.model";
import { LeadForm } from "@/features/forms/model/lead-form.model";
import { Favorite } from "@/features/favorites/model/favorite.model";
import { Setting } from "@/features/admin/model/setting.model";
import { computeLeadScore } from "@/features/leads/scoring";

const ROLE_NAMES: Record<RoleKey, string> = {
  admin: "Admin",
  salesManager: "Sales Manager",
  salesUser: "Sales User",
  executive: "Executive",
  viewer: "Viewer",
};

const PASSWORD = "Password123!";
const LABEL_OVERRIDES_KEY = "label.overrides";
const APPROVAL_RULES_KEY = "approval.rules";
const ORG_PROFILE_KEY = "org.profile";

const COMPANIES = [
  "Najd Industries", "Gulf Logistics", "Riyadh Tech", "Cedar Holdings", "Falcon Group",
  "Marina Developments", "Atlas Energy", "Vista Retail", "Orion Pharma", "Delta Foods",
  "Summit Construction", "Pearl Hospitality", "Nimbus Cloud", "Vanguard Finance", "Helix Health",
];
const PEOPLE = [
  "Khalid Al-Otaibi", "Mona Saleh", "Tariq Nasser", "Lina Haddad", "Yusuf Karim",
  "Aisha Rahman", "Omar Farouk", "Dana Aziz", "Sami Habib", "Reem Khalifa",
];
const CITIES = ["Riyadh", "Jeddah", "Dubai", "Doha", "Kuwait City", "Manama"];
const COUNTRIES = ["Saudi Arabia", "UAE", "Qatar", "Kuwait", "Bahrain"];
const INDUSTRIES = ["Technology", "Logistics", "Healthcare", "Finance", "Retail", "Energy"];
const JOB_TITLES = ["CEO", "CTO", "Procurement Lead", "Head of IT", "Operations Manager", "CFO", "Project Director"];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z]+/g, "");
}
function daysFromNow(d: number): Date {
  return new Date(Date.now() + d * 24 * 60 * 60 * 1000);
}

async function seed() {
  await connectDb();
  console.log("Connected. Seeding…");

  // ---- Roles ----
  const roleIds: Record<RoleKey, Types.ObjectId> = {} as Record<RoleKey, Types.ObjectId>;
  for (const key of ROLE_KEYS) {
    const role = await Role.findOneAndUpdate(
      { key },
      { key, name: ROLE_NAMES[key], isSystem: true, permissions: ROLE_PERMISSIONS[key] },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    roleIds[key] = role!._id as Types.ObjectId;
  }
  console.log(`Roles: ${ROLE_KEYS.length}`);

  // ---- Users (upsert by email; never force _id so re-seeding is idempotent) ----
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const userSpecs: { name: string; email: string; role: RoleKey; title: string }[] = [
    { name: "Avery Admin", email: "admin@sunnyday.app", role: "admin", title: "Platform Administrator" },
    { name: "Maya Manager", email: "manager@sunnyday.app", role: "salesManager", title: "Head of Sales" },
    { name: "Sara Sales", email: "sara@sunnyday.app", role: "salesUser", title: "Account Executive" },
    { name: "Omar Sales", email: "omar@sunnyday.app", role: "salesUser", title: "Account Executive" },
    { name: "Evan Exec", email: "exec@sunnyday.app", role: "executive", title: "Chief Revenue Officer" },
    { name: "Vera Viewer", email: "viewer@sunnyday.app", role: "viewer", title: "Sales Operations" },
  ];

  const userIds: Record<string, Types.ObjectId> = {};
  for (const u of userSpecs) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      { name: u.name, email: u.email, passwordHash, roleId: roleIds[u.role], title: u.title, isActive: true, locale: "en" },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    userIds[u.email] = doc!._id as Types.ObjectId;
  }

  const adminId = userIds["admin@sunnyday.app"];
  const managerId = userIds["manager@sunnyday.app"];
  const saraId = userIds["sara@sunnyday.app"];
  const omarId = userIds["omar@sunnyday.app"];
  // Wire the sales reps under the manager (team scope).
  await User.updateMany(
    { email: { $in: ["sara@sunnyday.app", "omar@sunnyday.app"] } },
    { $set: { managerId } },
  );
  console.log(`Users: ${userSpecs.length} (password for all: ${PASSWORD})`);

  const salesOwners = [saraId, omarId, managerId];

  // ---- Wipe demo data (keep users/roles) ----
  await Promise.all([
    Lead.deleteMany({}), Account.deleteMany({}), Contact.deleteMany({}), Opportunity.deleteMany({}),
    Activity.deleteMany({}), Note.deleteMany({}), Task.deleteMany({}), Tag.deleteMany({}),
    Approval.deleteMany({}), Notification.deleteMany({}), AutomationRule.deleteMany({}),
    SavedView.deleteMany({}), Goal.deleteMany({}), AuditLog.deleteMany({}),
    LeadForm.deleteMany({}), Favorite.deleteMany({}),
    Setting.deleteMany({ key: { $in: [LABEL_OVERRIDES_KEY, APPROVAL_RULES_KEY, ORG_PROFILE_KEY] } }),
  ]);

  // ---- Tags ----
  const tagSpecs = [
    { name: "Enterprise", color: "midnight" },
    { name: "Hot", color: "ember" },
    { name: "Renewal", color: "sage" },
    { name: "Partner", color: "amber" },
    { name: "Inbound", color: "sky" },
    { name: "Strategic", color: "goldenrod" },
  ];
  const tags = await Tag.create(tagSpecs.map((t) => ({ ...t, createdById: adminId })) as never);
  const tg = (tags as unknown as { _id: Types.ObjectId }[]).map((x) => x._id);
  const someTags = (i: number) => (i % 4 === 0 ? [tg[0], tg[5]] : i % 3 === 0 ? [tg[1], tg[4]] : i % 2 === 0 ? [tg[2]] : []);

  // ---- Accounts (10, rich) ----
  const accounts = await Account.create(
    COMPANIES.slice(0, 10).map((name, i) => {
      const owner = pick(salesOwners);
      const host = `${slug(name)}.com`;
      return {
        name,
        status: ACCOUNT_STATUSES[i % ACCOUNT_STATUSES.length],
        industry: pick(INDUSTRIES),
        city: pick(CITIES),
        country: pick(COUNTRIES),
        website: `https://www.${host}`,
        mainPhone: `+9665${Math.floor(10000000 + Math.random() * 89999999)}`,
        mainEmail: `info@${host}`,
        priority: pick(PRIORITIES),
        tagIds: someTags(i),
        ownerId: owner, createdById: owner, updatedById: owner,
      };
    }),
  );

  // ---- Contacts (12, rich, incl. a duplicate pair for the merge demo) ----
  const contactSpecs: Record<string, unknown>[] = PEOPLE.map((full, i) => {
    const [firstName, ...rest] = full.split(" ");
    const acc = accounts[i % accounts.length];
    const owner = pick(salesOwners);
    return {
      firstName,
      lastName: rest.join(" ") || firstName,
      email: `${slug(firstName)}@${slug(String(acc.name))}.com`,
      mobile: `+9665${Math.floor(10000000 + Math.random() * 89999999)}`,
      accountId: acc._id,
      jobTitle: pick(JOB_TITLES),
      contactType: CONTACT_TYPES[i % CONTACT_TYPES.length],
      influenceLevel: pick(INFLUENCE_LEVELS),
      relationshipStrength: pick(RELATIONSHIP_STRENGTHS),
      decisionRole: pick(["Economic buyer", "Champion", "Gatekeeper", "Technical evaluator"]),
      city: pick(CITIES),
      country: pick(COUNTRIES),
      status: "active",
      tagIds: someTags(i),
      ownerId: owner, createdById: owner, updatedById: owner,
    };
  });
  // Duplicate of the first contact (same email) — showcases dedup detection + merge.
  contactSpecs.push({
    firstName: PEOPLE[0].split(" ")[0],
    lastName: PEOPLE[0].split(" ").slice(1).join(" "),
    email: contactSpecs[0].email, // same email → duplicate
    mobile: `+9665${Math.floor(10000000 + Math.random() * 89999999)}`,
    accountId: accounts[1]._id,
    jobTitle: "Procurement Lead",
    contactType: "procurement",
    status: "active",
    ownerId: saraId, createdById: saraId, updatedById: saraId,
  });
  const contacts = await Contact.create(contactSpecs);

  // ---- Opportunities (10, span ALL stages incl. won/lost) ----
  const STAGE_PLAN = [
    "newOpportunity", "qualification", "needsAnalysis", "proposalPreparation",
    "proposalSubmitted", "negotiation", "won", "won", "lost", "negotiation",
  ] as const;
  const opportunities = (await Opportunity.create(
    STAGE_PLAN.map((stage, i) => {
      const acc = accounts[i % accounts.length];
      const owner = pick(salesOwners);
      const closed = stage === "won" || stage === "lost";
      const relatedContact = contacts.find((c) => String(c.accountId) === String(acc._id));
      return {
        name: `${acc.name} — ${pick(["Platform", "Expansion", "Renewal", "Pilot", "Managed Services"])}`,
        accountId: acc._id,
        relatedContactId: relatedContact?._id,
        stage,
        estimatedValue: (i + 2) * 22000 + 18000,
        expectedCloseDate: daysFromNow(closed ? -(i + 1) * 3 : (i - 2) * 12),
        probability: stage === "won" ? 100 : stage === "lost" ? 0 : 15 + i * 8,
        priority: pick(PRIORITIES),
        source: pick(OPPORTUNITY_SOURCES),
        nextStep: closed ? undefined : pick(["Send revised proposal", "Book technical review", "Align on pricing", "Confirm timeline"]),
        closedDate: closed ? daysFromNow(-(i + 1) * 3) : undefined,
        // Closed deals must predate their close (keeps sales-cycle analytics positive).
        createdAt: closed ? daysFromNow(-(i + 1) * 3 - 45 - i * 7) : undefined,
        lostReason: stage === "lost" ? "Chose a competitor on price" : undefined,
        tagIds: someTags(i),
        ownerId: owner, createdById: owner, updatedById: owner,
      };
    }) as never,
  )) as unknown as { _id: Types.ObjectId; ownerId: Types.ObjectId; name: string }[];

  // Deterministic demo opportunities live OUTSIDE the `opportunities` array — later
  // seed blocks index into it by position (opportunities[0], [5], …).
  // Won today → non-zero quota attainment on any demo date (goals).
  const wonTodayOpps = (await Opportunity.create([
    {
      name: "Falcon Retail — Expansion (won)", accountId: accounts[0]._id, stage: "won",
      estimatedValue: 95000, probability: 100, expectedCloseDate: new Date(), closedDate: new Date(),
      source: "outbound", ownerId: saraId, createdById: saraId, updatedById: saraId,
    },
    {
      name: "Marina Developments — Platform (won)", accountId: accounts[1]._id, stage: "won",
      estimatedValue: 62000, probability: 100, expectedCloseDate: new Date(), closedDate: new Date(),
      source: "referral", ownerId: omarId, createdById: omarId, updatedById: omarId,
    },
    {
      name: "Riyadh Tech — Renewal (won)", accountId: accounts[2]._id, stage: "won",
      estimatedValue: 48000, probability: 100, expectedCloseDate: new Date(), closedDate: new Date(),
      source: "inbound", ownerId: managerId, createdById: managerId, updatedById: managerId,
    },
  ] as never)) as unknown as { _id: Types.ObjectId }[];

  // High-value open deals → the win/loss approval gate demo (sara hits the gate live;
  // omar's deal is pre-approved below).
  const gatedOpps = (await Opportunity.create([
    {
      name: "Falcon Group — Enterprise Rollout", accountId: accounts[4]._id,
      relatedContactId: contacts.find((c) => String(c.accountId) === String(accounts[4]._id))?._id,
      stage: "negotiation", estimatedValue: 120000, expectedCloseDate: daysFromNow(14),
      probability: 70, priority: "high", source: "outbound", nextStep: "Final legal review",
      tagIds: [tg[0], tg[5]], ownerId: saraId, createdById: saraId, updatedById: saraId,
    },
    {
      name: "Atlas Energy — Multi-site License", accountId: accounts[6]._id,
      relatedContactId: contacts.find((c) => String(c.accountId) === String(accounts[6]._id))?._id,
      stage: "proposalSubmitted", estimatedValue: 95000, expectedCloseDate: daysFromNow(21),
      probability: 60, priority: "urgent", source: "partner", nextStep: "Procurement sign-off",
      tagIds: [tg[1]], ownerId: omarId, createdById: omarId, updatedById: omarId,
    },
  ] as never)) as unknown as { _id: Types.ObjectId }[];

  // ---- Historical closed opportunities (trailing 8 months) ----
  // Powers the revenue trend, avg deal size / sales-cycle and lost-reason analytics.
  // Mongoose honors an explicitly supplied createdAt on insert (timestamps only fill
  // the path when absent), so back-dated cycles stay positive.
  const LOST_REASONS = [
    "Chose a competitor on price",
    "Budget cut",
    "No decision — stalled",
    "Timeline slipped",
    "Feature gap",
  ];
  const dayMs = 24 * 60 * 60 * 1000;
  const historicalOpps: Record<string, unknown>[] = [];
  for (let m = 1; m <= 8; m++) {
    const wonPerMonth = 2 + (m % 2); // 2-3 wins per month
    for (let j = 0; j < wonPerMonth; j++) {
      const owner = salesOwners[(m + j) % salesOwners.length];
      const acc = accounts[(m + j) % accounts.length];
      const closedDate = daysFromNow(-(m * 30 + j * 9 + 3));
      const cycleDays = 30 + ((m * 13 + j * 29) % 91); // 30..120 days
      historicalOpps.push({
        name: `${acc.name} — ${["Platform", "Expansion", "Renewal", "Managed Services"][(m + j) % 4]} '${m}.${j}`,
        accountId: acc._id,
        stage: "won",
        estimatedValue: (30 + ((m * 17 + j * 23) % 111)) * 1000, // 30k..140k
        probability: 100,
        expectedCloseDate: closedDate,
        closedDate,
        createdAt: new Date(closedDate.getTime() - cycleDays * dayMs),
        source: OPPORTUNITY_SOURCES[(m + j) % OPPORTUNITY_SOURCES.length],
        ownerId: owner, createdById: owner, updatedById: owner,
      });
    }
  }
  for (let k = 0; k < 7; k++) {
    const owner = salesOwners[k % salesOwners.length];
    const acc = accounts[(k + 3) % accounts.length];
    const closedDate = daysFromNow(-(k * 25 + 10));
    historicalOpps.push({
      name: `${acc.name} — Pilot ${k + 1} (lost)`,
      accountId: acc._id,
      stage: "lost",
      estimatedValue: (20 + k * 12) * 1000,
      probability: 0,
      expectedCloseDate: closedDate,
      closedDate,
      createdAt: new Date(closedDate.getTime() - (25 + k * 11) * dayMs),
      // one lost deal without a reason → exercises the "unspecified" analytics bucket
      lostReason: k === 6 ? undefined : LOST_REASONS[k % LOST_REASONS.length],
      ownerId: owner, createdById: owner, updatedById: owner,
    });
  }
  // Far-out open deals → 5-6 forecast buckets by expected close month.
  const FAR_STAGES = ["qualification", "needsAnalysis", "proposalPreparation", "negotiation"] as const;
  const farOutOpps = [100, 125, 145, 160].map((days, i) => {
    const owner = salesOwners[i % salesOwners.length];
    const acc = accounts[(i + 5) % accounts.length];
    return {
      name: `${acc.name} — Roadmap ${i + 1}`,
      accountId: acc._id,
      stage: FAR_STAGES[i],
      estimatedValue: (45 + i * 20) * 1000,
      probability: 25 + i * 15,
      expectedCloseDate: daysFromNow(days),
      source: pick(OPPORTUNITY_SOURCES),
      ownerId: owner, createdById: owner, updatedById: owner,
    };
  });
  await Opportunity.create([...historicalOpps, ...farOutOpps] as never);
  console.log(
    `Historical opportunities: ${historicalOpps.length} closed (8 months) + ${farOutOpps.length} far-out open`,
  );

  // ---- Leads (28, scored, every status, mixed follow-ups) ----
  const LEAD_STATUS_PLAN = [
    "new", "assigned", "contacted", "inDiscussion", "qualified", "unqualified", "converted", "lost",
  ] as const;
  const leadDocs = Array.from({ length: 28 }).map((_, i) => {
    const owner = pick(salesOwners);
    const company = pick(COMPANIES);
    const person = pick(PEOPLE);
    const status = LEAD_STATUS_PLAN[i % LEAD_STATUS_PLAN.length];
    const base = {
      name: `${company} — Inbound ${i + 1}`,
      companyName: company,
      contactPerson: person,
      email: `${slug(person.split(" ")[0])}${i}@example.com`,
      mobile: `+9665${Math.floor(10000000 + Math.random() * 89999999)}`,
      status,
      source: pick(LEAD_SOURCES),
      priority: pick(PRIORITIES),
      estimatedValue: Math.floor(5 + Math.random() * 95) * 1000,
      city: pick(CITIES),
      country: pick(COUNTRIES),
      industry: pick(INDUSTRIES),
      interestLevel: pick(["low", "medium", "high"] as const),
      budgetAvailable: Math.random() > 0.45,
      decisionMakerIdentified: Math.random() > 0.45,
      needIdentified: Math.random() > 0.4,
      nextFollowUpAt:
        status === "converted" || status === "lost" || status === "unqualified"
          ? undefined
          : daysFromNow(Math.floor(-6 + Math.random() * 18)),
      // Spread lead creation over ~7.5 months → new-leads trend has real history.
      createdAt: daysFromNow(-(i * 8) - 1),
      tagIds: someTags(i),
      ownerId: owner, createdById: owner, updatedById: owner,
    };
    const scored = computeLeadScore(base);
    return { ...base, score: scored.score, scoreBand: scored.band };
  });
  const leads = await Lead.create(leadDocs);

  // ---- Activities (created per lead + a rich varied timeline on the first records) ----
  const activityDocs: Record<string, unknown>[] = leads.map((l) => ({
    type: "created", isSystem: true, relatedType: "Lead", relatedId: l._id,
    subject: l.name, occurredAt: l.get("createdAt") ?? new Date(), ownerId: l.ownerId, createdById: l.ownerId,
  }));
  const VARIED = ["call", "meeting", "email", "internalNote", "followUp"] as const;
  leads.slice(0, 6).forEach((l, i) => {
    activityDocs.push({
      type: VARIED[i % VARIED.length], isSystem: false, relatedType: "Lead", relatedId: l._id,
      subject: pick(["Intro call", "Discovery meeting", "Sent overview deck", "Internal sync", "Follow-up email"]),
      description: "Logged during qualification.", occurredAt: daysFromNow(-i - 1),
      ownerId: l.ownerId, createdById: l.ownerId,
    });
  });
  opportunities.slice(0, 5).forEach((o, i) => {
    activityDocs.push({
      type: VARIED[i % VARIED.length], isSystem: false, relatedType: "Opportunity", relatedId: o._id,
      subject: pick(["Pricing discussion", "Solution demo", "Proposal walkthrough", "Stakeholder call"]),
      occurredAt: daysFromNow(-i - 1), ownerId: o.ownerId, createdById: o.ownerId,
    });
  });
  // Human activity history (trailing 90 days, every type) → activity mix + rep analytics.
  const ALL_HUMAN_TYPES = [
    "call", "meeting", "email", "siteVisit", "followUp", "proposalReview", "internalNote",
  ] as const;
  for (let i = 0; i < 24; i++) {
    const owner = salesOwners[i % salesOwners.length];
    const lead = leads[i % leads.length];
    activityDocs.push({
      type: ALL_HUMAN_TYPES[i % ALL_HUMAN_TYPES.length], isSystem: false,
      relatedType: "Lead", relatedId: lead._id,
      subject: pick([
        "Check-in call", "Quarterly review", "Pricing follow-up",
        "Site walkthrough", "Proposal review", "Sync notes",
      ]),
      occurredAt: daysFromNow(-(((i * 4) % 90) + 1)),
      ownerId: owner, createdById: owner,
    });
  }
  await Activity.insertMany(activityDocs);

  // ---- Notes (incl. @mention tokens + reactions between the seeded personas) ----
  const seededNotes = await Note.insertMany([
    { body: "Budget confirmed for Q3. Decision expected after the board meeting.", relatedType: "Lead", relatedId: leads[0]._id, ownerId: leads[0].ownerId, createdById: leads[0].ownerId, updatedById: leads[0].ownerId },
    { body: "Competitor is incumbent — emphasize private deployment + support SLA.", relatedType: "Opportunity", relatedId: opportunities[0]._id, ownerId: opportunities[0].ownerId, createdById: opportunities[0].ownerId, updatedById: opportunities[0].ownerId },
    { body: "Key account — assign a dedicated success manager post-sale.", relatedType: "Account", relatedId: accounts[0]._id, ownerId: accounts[0].ownerId, createdById: accounts[0].ownerId, updatedById: accounts[0].ownerId },
    { body: `@[Sara Sales](${String(saraId)}) can you confirm the budget before the board meeting?`, relatedType: "Lead", relatedId: leads[0]._id, mentionedUserIds: [saraId], reactions: [{ userId: saraId, emoji: "👍" }, { userId: omarId, emoji: "👀" }], ownerId: managerId, createdById: managerId, updatedById: managerId },
    { body: `Competitor pressure here — @[Maya Manager](${String(managerId)}) please review our discount ceiling before Thursday.`, relatedType: "Opportunity", relatedId: opportunities[0]._id, mentionedUserIds: [managerId], reactions: [{ userId: managerId, emoji: "✅" }], ownerId: saraId, createdById: saraId, updatedById: saraId },
    { body: `@[Sara Sales](${String(saraId)}) @[Maya Manager](${String(managerId)}) — QBR prep notes are in; flag anything missing.`, relatedType: "Account", relatedId: accounts[0]._id, mentionedUserIds: [saraId, managerId], ownerId: omarId, createdById: omarId, updatedById: omarId },
  ]);
  // A threaded reply on the manager's mention note (demonstrates one-level threads).
  await Note.insertMany([
    { body: `Confirmed — budget approved this morning. @[Maya Manager](${String(managerId)})`, relatedType: "Lead", relatedId: leads[0]._id, parentNoteId: seededNotes[3]._id, mentionedUserIds: [managerId], reactions: [{ userId: managerId, emoji: "🎉" }], ownerId: saraId, createdById: saraId, updatedById: saraId },
  ]);

  // ---- Tasks (every bucket: overdue, due today, upcoming, completed, waiting, cancelled) ----
  await Task.insertMany([
    { title: "Call back about pilot scope", assignedToId: saraId, dueDate: daysFromNow(-2), status: "notStarted", priority: "high", relatedType: "Lead", relatedId: leads[0]._id, ownerId: saraId, createdById: managerId, updatedById: managerId },
    { title: "Send proposal draft", assignedToId: saraId, dueDate: daysFromNow(0), status: "inProgress", priority: "urgent", relatedType: "Opportunity", relatedId: opportunities[0]._id, ownerId: saraId, createdById: managerId, updatedById: managerId },
    { title: "Confirm demo attendees", assignedToId: saraId, dueDate: daysFromNow(0), status: "notStarted", priority: "medium", relatedType: "Opportunity", relatedId: opportunities[3]._id, ownerId: saraId, createdById: saraId, updatedById: saraId },
    { title: "Schedule discovery meeting", assignedToId: omarId, dueDate: daysFromNow(-1), status: "notStarted", priority: "medium", relatedType: "Lead", relatedId: leads[1]._id, ownerId: omarId, createdById: managerId, updatedById: managerId },
    { title: "Prepare renewal quote", assignedToId: omarId, dueDate: daysFromNow(4), status: "notStarted", priority: "medium", relatedType: "Opportunity", relatedId: opportunities[1]._id, ownerId: omarId, createdById: omarId, updatedById: omarId },
    { title: "Follow up on contract terms", assignedToId: saraId, dueDate: daysFromNow(6), status: "waiting", priority: "low", relatedType: "Account", relatedId: accounts[0]._id, ownerId: saraId, createdById: saraId, updatedById: saraId },
    { title: "Kickoff call notes shared", assignedToId: saraId, dueDate: daysFromNow(-4), status: "completed", priority: "medium", relatedType: "Opportunity", relatedId: opportunities[6]._id, completedAt: daysFromNow(-3), ownerId: saraId, createdById: saraId, updatedById: saraId },
    { title: "Duplicate outreach (cancelled)", assignedToId: omarId, dueDate: daysFromNow(-3), status: "cancelled", priority: "low", relatedType: "Lead", relatedId: leads[2]._id, ownerId: omarId, createdById: omarId, updatedById: omarId },
  ]);

  // ---- Approvals (submitted + decided, for all tabs; incl. the pre-approved gate demo) ----
  await Approval.insertMany([
    { type: "proposalSubmission", relatedType: "Opportunity", relatedId: opportunities[0]._id, relatedName: opportunities[0].name, requestedById: saraId, approverId: managerId, status: "submitted", requestComment: "Proposal ready for sign-off", submittedAt: new Date() },
    { type: "discountRequest", relatedType: "Opportunity", relatedId: opportunities[9]._id, relatedName: opportunities[9].name, requestedById: omarId, approverId: managerId, status: "submitted", requestComment: "Requesting 12% discount to close", submittedAt: new Date() },
    { type: "proposalSubmission", relatedType: "Opportunity", relatedId: opportunities[6]._id, relatedName: opportunities[6].name, requestedById: saraId, approverId: managerId, status: "approved", requestComment: "Final pricing attached", approvalComment: "Approved — go ahead.", submittedAt: daysFromNow(-5), decisionAt: daysFromNow(-4) },
    { type: "discountRequest", relatedType: "Opportunity", relatedId: opportunities[8]._id, relatedName: opportunities[8].name, requestedById: omarId, approverId: managerId, status: "rejected", requestComment: "20% discount request", approvalComment: "Too steep — cap at 10%.", submittedAt: daysFromNow(-6), decisionAt: daysFromNow(-5) },
    { type: "opportunityWonLost", relatedType: "Opportunity", relatedId: gatedOpps[1]._id, relatedName: "Atlas Energy — Multi-site License", requestedById: omarId, approverId: managerId, status: "approved", amount: 95000, requestComment: "Ready to close — requesting sign-off per policy.", approvalComment: "Cleared to close.", submittedAt: daysFromNow(-2), decisionAt: daysFromNow(-1) },
  ]);

  // ---- Notifications (varied, some read) ----
  await Notification.insertMany([
    { userId: saraId, type: "taskAssigned", title: "Task due today: Send proposal draft", relatedType: "Opportunity", relatedId: opportunities[0]._id, isRead: false },
    { userId: saraId, type: "followUpOverdue", title: "Lead follow-up overdue", relatedType: "Lead", relatedId: leads[0]._id, isRead: false },
    { userId: saraId, type: "approvalApproved", title: "Your proposal was approved", relatedType: "Opportunity", relatedId: opportunities[6]._id, isRead: true, readAt: daysFromNow(-4) },
    { userId: omarId, type: "approvalRejected", title: "Discount request rejected", relatedType: "Opportunity", relatedId: opportunities[8]._id, isRead: false },
    { userId: managerId, type: "approvalRequested", title: "Approval requested: proposal submission", relatedType: "Opportunity", relatedId: opportunities[0]._id, isRead: false },
    { userId: managerId, type: "leadAssigned", title: "A new lead was assigned to your team", relatedType: "Lead", relatedId: leads[3]._id, isRead: true, readAt: daysFromNow(-1) },
    { userId: saraId, type: "commentMention", title: `Maya Manager mentioned you on ${leads[0].name}`, body: "Sara Sales can you confirm the budget before the board meeting?", relatedType: "Lead", relatedId: leads[0]._id, isRead: false },
    { userId: managerId, type: "commentMention", title: `Sara Sales mentioned you on ${opportunities[0].name}`, body: "Competitor pressure here — Maya Manager please review our discount ceiling before Thursday.", relatedType: "Opportunity", relatedId: opportunities[0]._id, isRead: false },
    { userId: saraId, type: "commentMention", title: `Omar Sales mentioned you on ${accounts[0].name}`, relatedType: "Account", relatedId: accounts[0]._id, isRead: false },
    { userId: managerId, type: "commentMention", title: `Omar Sales mentioned you on ${accounts[0].name}`, relatedType: "Account", relatedId: accounts[0]._id, isRead: true, readAt: daysFromNow(-1) },
  ]);

  // ---- Automations ----
  await AutomationRule.insertMany([
    { name: "New lead → follow-up task", module: "lead", event: "created", conditions: [], actions: [{ type: "createTask", params: { title: "Qualify new lead", dueInDays: "2" } }], isActive: true, createdById: adminId },
    { name: "Opportunity won → notify manager", module: "opportunity", event: "stageChanged", conditions: [{ field: "stage", op: "eq", value: "won" }], actions: [{ type: "notify", params: { title: "Deal won — schedule onboarding" } }], isActive: true, createdById: adminId },
    { name: "Lead qualified → tag Hot (draft)", module: "lead", event: "statusChanged", conditions: [{ field: "status", op: "eq", value: "qualified" }], actions: [{ type: "setField", params: { field: "priority", value: "high" } }], isActive: false, createdById: adminId },
  ]);

  // ---- Saved views ----
  await SavedView.insertMany([
    { userId: saraId, module: "lead", name: "Hot leads", config: { query: "sort=-score" } },
    { userId: omarId, module: "lead", name: "Newest first", config: { query: "sort=-createdAt" } },
    { userId: managerId, module: "opportunity", name: "Negotiation stage", config: { query: "stage=negotiation" }, isShared: true },
  ]);

  // ---- Goals (month/quarter/year mix so every period tab demos) ----
  const now = new Date();
  const m = { s: startOfMonth(now), e: endOfMonth(now) };
  const q = { s: startOfQuarter(now), e: endOfQuarter(now) };
  const y = { s: startOfYear(now), e: endOfYear(now) };
  await Goal.insertMany([
    { scope: "user", refId: saraId, metric: "revenueWon", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 150000, createdById: managerId },
    { scope: "user", refId: omarId, metric: "revenueWon", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 120000, createdById: managerId },
    { scope: "user", refId: saraId, metric: "dealCount", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 3, createdById: managerId },
    { scope: "user", refId: omarId, metric: "leadsCreated", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 12, createdById: managerId },
    { scope: "user", refId: managerId, metric: "revenueWon", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 100000, createdById: adminId },
    { scope: "team", refId: managerId, metric: "dealCount", periodType: "month", periodStart: m.s, periodEnd: m.e, target: 8, createdById: adminId },
    { scope: "team", refId: managerId, metric: "revenueWon", periodType: "quarter", periodStart: q.s, periodEnd: q.e, target: 900000, createdById: adminId },
    { scope: "team", refId: managerId, metric: "leadsCreated", periodType: "year", periodStart: y.s, periodEnd: y.e, target: 120, createdById: adminId },
  ]);

  // ---- Admin label overrides (showcases editable status/stage labels) ----
  await Setting.findOneAndUpdate(
    { key: LABEL_OVERRIDES_KEY },
    {
      key: LABEL_OVERRIDES_KEY,
      updatedById: adminId,
      value: {
        "status.opportunity.newOpportunity": "Discovery",
        "status.lead.inDiscussion": "In Negotiation",
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  // ---- Deal governance rules (win/loss gate on ≥ 50k; conversion gate off for one-click demo) ----
  await Setting.findOneAndUpdate(
    { key: APPROVAL_RULES_KEY },
    {
      key: APPROVAL_RULES_KEY,
      updatedById: adminId,
      value: { winLoss: { enabled: true, threshold: 50000 }, leadConversion: { enabled: false } },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  // ---- Organization profile (currency / timezone / date format) ----
  await Setting.findOneAndUpdate(
    { key: ORG_PROFILE_KEY },
    {
      key: ORG_PROFILE_KEY,
      updatedById: adminId,
      value: {
        name: "Sunnyday Workspace",
        currency: "USD",
        timezone: "Asia/Riyadh",
        dateFormat: "dd MMM yyyy",
        fiscalYearStartMonth: 1,
        businessHoursStart: 9,
        businessHoursEnd: 17,
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  // ---- Web-to-lead form (public capture demo — /f/contact-sales) ----
  await LeadForm.create({
    name: "Contact sales",
    slug: "contact-sales",
    title: "Talk to our sales team",
    description: "Tell us a little about your company and we'll get back to you within one business day.",
    locale: "en",
    isActive: true,
    assignToId: saraId,
    createdById: adminId,
    updatedById: adminId,
    submissionCount: 0,
    fields: [
      { key: "name", required: true, order: 0 },
      { key: "companyName", required: true, order: 1 },
      { key: "contactPerson", required: true, order: 2 },
      { key: "email", required: true, order: 3 },
      { key: "mobile", required: false, order: 4 },
      { key: "city", required: false, order: 5 },
    ],
  });

  // ---- Favorites (pinned records demo for Sara) ----
  await Favorite.create([
    { userId: saraId, entityType: "Opportunity", entityId: gatedOpps[0]._id, label: "Falcon Group — Enterprise Rollout" },
    { userId: saraId, entityType: "Lead", entityId: leads[0]._id, label: leads[0].name },
  ]);

  // ---- Audit history (record field-history demo on flagship records) ----
  const nameOf: Record<string, string> = {
    [String(saraId)]: "Sara Sales",
    [String(omarId)]: "Omar Sales",
    [String(managerId)]: "Maya Manager",
    [String(adminId)]: "Avery Admin",
  };
  const flagLead = leads[2]; // status plan index 2 → "contacted"
  const flagOpp = opportunities[5]; // STAGE_PLAN[5] → "negotiation"
  const flagAcc = accounts[0];
  const otherOwner = (id: Types.ObjectId) => (String(id) === String(saraId) ? omarId : saraId);
  const otherPriority = (p?: string) => (p === "high" ? "medium" : "high");

  await AuditLog.insertMany([
    // Lead: create → assigned → field edits → contacted
    { userId: flagLead.ownerId, userName: nameOf[String(flagLead.ownerId)], action: "create", entityType: "Lead", entityId: flagLead._id, entityName: flagLead.name, after: { status: "new" }, createdAt: daysFromNow(-7) },
    { userId: managerId, userName: "Maya Manager", action: "assignmentChange", entityType: "Lead", entityId: flagLead._id, entityName: flagLead.name, before: { ownerId: String(otherOwner(flagLead.ownerId)) }, after: { ownerId: String(flagLead.ownerId) }, createdAt: daysFromNow(-6) },
    { userId: flagLead.ownerId, userName: nameOf[String(flagLead.ownerId)], action: "statusChange", entityType: "Lead", entityId: flagLead._id, entityName: flagLead.name, before: { status: "new" }, after: { status: "assigned" }, createdAt: daysFromNow(-5) },
    { userId: managerId, userName: "Maya Manager", action: "update", entityType: "Lead", entityId: flagLead._id, entityName: flagLead.name, before: { estimatedValue: (flagLead.estimatedValue ?? 50000) - 15000, priority: otherPriority(flagLead.priority ?? undefined) }, after: { estimatedValue: flagLead.estimatedValue, priority: flagLead.priority }, createdAt: daysFromNow(-3) },
    { userId: flagLead.ownerId, userName: nameOf[String(flagLead.ownerId)], action: "statusChange", entityType: "Lead", entityId: flagLead._id, entityName: flagLead.name, before: { status: "assigned" }, after: { status: "contacted" }, createdAt: daysFromNow(-1) },
    // Opportunity: create → value/probability edit → stage move to negotiation
    { userId: flagOpp.ownerId, userName: nameOf[String(flagOpp.ownerId)], action: "create", entityType: "Opportunity", entityId: flagOpp._id, entityName: flagOpp.name, createdAt: daysFromNow(-9) },
    { userId: flagOpp.ownerId, userName: nameOf[String(flagOpp.ownerId)], action: "update", entityType: "Opportunity", entityId: flagOpp._id, entityName: flagOpp.name, before: { estimatedValue: 120000, probability: 45 }, after: { estimatedValue: (5 + 2) * 22000 + 18000, probability: 15 + 5 * 8 }, createdAt: daysFromNow(-4) },
    { userId: flagOpp.ownerId, userName: nameOf[String(flagOpp.ownerId)], action: "stageChange", entityType: "Opportunity", entityId: flagOpp._id, entityName: flagOpp.name, before: { stage: "proposalSubmitted" }, after: { stage: "negotiation" }, createdAt: daysFromNow(-2) },
    // Account: phone/priority edit → reassignment
    { userId: managerId, userName: "Maya Manager", action: "update", entityType: "Account", entityId: flagAcc._id, entityName: flagAcc.name, before: { mainPhone: "+96650000000", priority: otherPriority(flagAcc.priority ?? undefined) }, after: { mainPhone: flagAcc.mainPhone, priority: flagAcc.priority }, createdAt: daysFromNow(-5) },
    { userId: managerId, userName: "Maya Manager", action: "assignmentChange", entityType: "Account", entityId: flagAcc._id, entityName: flagAcc.name, before: { ownerId: String(otherOwner(flagAcc.ownerId)) }, after: { ownerId: String(flagAcc.ownerId) }, createdAt: daysFromNow(-2) },
  ]);

  // ---- Migration: ensure indexes match the current schemas in the target DB ----
  await Promise.all([
    User.syncIndexes(), Lead.syncIndexes(), Account.syncIndexes(), Contact.syncIndexes(),
    Opportunity.syncIndexes(), Task.syncIndexes(), Activity.syncIndexes(), Note.syncIndexes(),
    Approval.syncIndexes(), Notification.syncIndexes(), Tag.syncIndexes(), AutomationRule.syncIndexes(),
    SavedView.syncIndexes(), Goal.syncIndexes(), Setting.syncIndexes(), AuditLog.syncIndexes(),
    LeadForm.syncIndexes(), Favorite.syncIndexes(),
  ]);

  console.log("─".repeat(60));
  console.log(`CRM    : ${leads.length} leads · ${accounts.length} accounts · ${contacts.length} contacts · ${opportunities.length + wonTodayOpps.length + gatedOpps.length + historicalOpps.length + farOutOpps.length} opportunities (incl. ${historicalOpps.length} historical closed over 8 months)`);
  console.log(`Work   : 8 tasks · 5 approvals · 10 notifications · ${activityDocs.length} activities · 6 notes`);
  console.log(`Power  : ${tagSpecs.length} tags · 3 automations · 3 saved views · 8 goals · 2 label overrides · 10 audit entries`);
  console.log(`Round2 : 7 notes (incl. 1 threaded reply + reactions) · 1 web form · 2 pinned favorites`);
  console.log(`Demo   : 1 duplicate contact (for merge) · opportunities incl. won/lost · leads across every status`);
  console.log(`Demo   : governance — win/loss approvals enforced ≥ 50,000 (sara's Falcon deal hits the gate; omar's Atlas deal is pre-approved)`);
  console.log(`Demo   : web form → POST /f/contact-sales creates a lead for Sara (automation fires a follow-up task)`);
  console.log("Indexes synced. ✅ Seed complete.");
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
