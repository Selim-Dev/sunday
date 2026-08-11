"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { MENTION_BODY_MAX, hasInvalidMentionTokens, stripMentions } from "@/lib/mentions";
import { RELATED_TYPES, type RelatedType } from "@/lib/model";
import { notifyMentions, resolveMentionedUsers } from "@/server/mention-target";
import { checkRecordAccess } from "@/server/record-access";
import { REACTION_EMOJIS } from "@/features/notes/constants";
import { Note } from "@/features/notes/model/note.model";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const NOTE_RELATED = ["Lead", "Contact", "Account", "Opportunity", "Task", "Activity"] as const;

const createNoteSchema = z.object({
  relatedType: z.enum(NOTE_RELATED),
  relatedId: objectId,
  parentNoteId: objectId.optional(),
  body: z
    .string()
    .trim()
    .min(1, "Note cannot be empty")
    .max(MENTION_BODY_MAX, "Note is too long")
    .refine((b) => !hasInvalidMentionTokens(b), "Mentions are invalid — remove and re-insert them"),
});

const deleteNoteSchema = z.object({ id: objectId });

const toggleReactionSchema = z.object({ noteId: objectId, emoji: z.enum(REACTION_EMOJIS) });

export const createNote = action(createNoteSchema, async ({ input, user }) => {
  await guard(user, "note", "create");
  const owner = new Types.ObjectId(user.userId);

  // Replies inherit the parent's record — client-sent relatedType/relatedId are ignored.
  let relatedType: (typeof NOTE_RELATED)[number] = input.relatedType;
  let relatedId = input.relatedId;
  let parentNoteId: Types.ObjectId | null = null;
  if (input.parentNoteId) {
    const parent = await Note.findById(input.parentNoteId);
    if (!parent || parent.isDeleted) throw new NotFoundError();
    if (parent.parentNoteId) throw new ActionError("Replies cannot be nested");
    relatedType = parent.relatedType as (typeof NOTE_RELATED)[number];
    relatedId = String(parent.relatedId);
    parentNoteId = parent._id;
  }

  // A note author must be able to view the parent record — otherwise a note,
  // timeline entry and mention notifications could be injected onto a record
  // outside the caller's scope.
  if ((await checkRecordAccess(user, relatedType, relatedId)) !== "ok") {
    throw new NotFoundError();
  }

  const mentioned = await resolveMentionedUsers(input.body);
  const note = await Note.create({
    body: input.body,
    relatedType,
    relatedId: new Types.ObjectId(relatedId),
    parentNoteId,
    mentionedUserIds: mentioned.map((u) => u._id),
    ownerId: owner,
    createdById: owner,
    updatedById: owner,
  });

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Note",
    entityId: String(note._id),
    entityName: `Note on ${relatedType}`,
  });

  if ((RELATED_TYPES as readonly string[]).includes(relatedType)) {
    await writeTimeline({
      type: "internalNote",
      relatedType: relatedType as RelatedType,
      relatedId,
      actorId: user.userId,
      description: stripMentions(input.body).slice(0, 280),
    });
  }

  await notifyMentions({
    actor: user,
    mentioned,
    body: input.body,
    relatedType,
    relatedId,
  });

  return { id: String(note._id) };
});

// Reactions are reversible presence signals, not business-data changes — no audit/timeline/notify.
export const toggleReaction = action(toggleReactionSchema, async ({ input, user }) => {
  await guard(user, "note", "create");
  const note = await Note.findById(input.noteId).select("relatedType relatedId isDeleted").lean();
  if (!note || note.isDeleted) throw new NotFoundError();
  if ((await checkRecordAccess(user, note.relatedType, String(note.relatedId))) !== "ok") {
    throw new NotFoundError();
  }

  const userId = new Types.ObjectId(user.userId);
  // Atomic toggle — the $elemMatch / $not guards make concurrent clicks
  // idempotent (no duplicate or lost reactions from a read-modify-write race).
  const removed = await Note.updateOne(
    { _id: input.noteId, reactions: { $elemMatch: { userId, emoji: input.emoji } } },
    { $pull: { reactions: { userId, emoji: input.emoji } } },
  );
  if (removed.modifiedCount === 1) return { id: input.noteId, reacted: false };

  await Note.updateOne(
    { _id: input.noteId, reactions: { $not: { $elemMatch: { userId, emoji: input.emoji } } } },
    { $push: { reactions: { userId, emoji: input.emoji } } },
  );
  return { id: input.noteId, reacted: true };
});

export const deleteNote = action(deleteNoteSchema, async ({ input, user }) => {
  const note = await Note.findById(input.id);
  if (!note || note.isDeleted) throw new NotFoundError();
  await guard(user, "note", "delete", note);
  note.isDeleted = true;
  await note.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Note",
    entityId: input.id,
  });
  return { id: input.id };
});
