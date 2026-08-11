import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields } from "@/lib/model";
import { REACTION_EMOJIS } from "@/features/notes/constants";

const NOTE_RELATED_TYPES = ["Lead", "Contact", "Account", "Opportunity", "Task", "Activity"] as const;

const reactionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, enum: REACTION_EMOJIS, required: true },
  },
  { _id: false },
);

const noteSchema = new Schema(
  {
    body: { type: String, required: true },
    relatedType: { type: String, enum: NOTE_RELATED_TYPES, required: true },
    relatedId: { type: Schema.Types.ObjectId, refPath: "relatedType", required: true, index: true },
    // One thread level only: replies carry the parent's id and can never be parents.
    parentNoteId: { type: Schema.Types.ObjectId, ref: "Note", index: true, default: null },
    reactions: { type: [reactionSchema], default: [] },
    // Denormalized from @[Name](userId) tokens in `body` for "notes mentioning user X" queries.
    mentionedUserIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    ...auditableFields,
  },
  { timestamps: true },
);

noteSchema.index({ relatedType: 1, relatedId: 1, createdAt: -1 });
noteSchema.index({ mentionedUserIds: 1 });

export type NoteDoc = InferSchemaType<typeof noteSchema>;

export const Note: Model<NoteDoc> =
  (models.Note as Model<NoteDoc>) ?? model<NoteDoc>("Note", noteSchema);
