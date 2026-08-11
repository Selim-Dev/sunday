import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { REACTION_EMOJIS } from "@/features/notes/constants";
import { Note } from "@/features/notes/model/note.model";
import "@/features/auth/model/user.model";

export type NoteReactionSummary = {
  emoji: string;
  count: number;
  mine: boolean;
  /** First 5 reactor names, for the pill tooltip. */
  names: string[];
};

export type NoteDTO = {
  id: string;
  body: string;
  author: { id: string; name: string } | null;
  createdAt: string;
  /** True → deleted parent kept as a placeholder shell above its live replies. */
  isDeleted: boolean;
  reactions: NoteReactionSummary[];
  /** Populated on top-level notes only (ascending); always [] on replies. */
  replies: NoteDTO[];
};

type RawReaction = { userId: { id: string; name: string } | string | null; emoji: string };

function summarizeReactions(reactions: RawReaction[], viewerId: string): NoteReactionSummary[] {
  return REACTION_EMOJIS.flatMap((emoji) => {
    const hits = reactions.filter((r) => r.emoji === emoji);
    if (!hits.length) return [];
    const mine = hits.some((r) =>
      typeof r.userId === "object" && r.userId ? r.userId.id === viewerId : r.userId === viewerId,
    );
    const names = hits
      .map((r) => (typeof r.userId === "object" && r.userId ? r.userId.name : null))
      .filter((n): n is string => Boolean(n))
      .slice(0, 5);
    return [{ emoji, count: hits.length, mine, names }];
  });
}

export async function listNotes(
  relatedType: string,
  relatedId: string,
  viewerId: string,
): Promise<NoteDTO[]> {
  await connectDb();
  if (!Types.ObjectId.isValid(relatedId)) return [];
  // Deleted docs are fetched too: deleted parents with live replies render as placeholders.
  const filter: Record<string, unknown> = {
    relatedType,
    relatedId: new Types.ObjectId(relatedId),
  };
  const docs = await Note.find(filter)
    .sort({ createdAt: -1 })
    .populate("createdById", "name")
    .populate("reactions.userId", "name")
    .lean();

  const rows = docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    const isDeleted = Boolean(raw.isDeleted);
    const dto: NoteDTO = {
      id: raw.id as string,
      body: isDeleted ? "" : (raw.body as string),
      author: isDeleted ? null : ((raw.createdById as { id: string; name: string } | null) ?? null),
      createdAt: raw.createdAt as string,
      isDeleted,
      reactions: isDeleted
        ? []
        : summarizeReactions((raw.reactions as RawReaction[] | undefined) ?? [], viewerId),
      replies: [],
    };
    return { parentNoteId: (raw.parentNoteId as string | null) ?? null, dto };
  });

  const repliesByParent = new Map<string, NoteDTO[]>();
  for (const row of rows) {
    if (!row.parentNoteId || row.dto.isDeleted) continue;
    const list = repliesByParent.get(row.parentNoteId) ?? [];
    list.push(row.dto);
    repliesByParent.set(row.parentNoteId, list);
  }

  const result: NoteDTO[] = [];
  for (const row of rows) {
    if (row.parentNoteId) continue;
    // Fetch is newest-first; replies read top-down, so flip them ascending.
    const replies = (repliesByParent.get(row.dto.id) ?? []).reverse();
    if (row.dto.isDeleted && replies.length === 0) continue;
    result.push({ ...row.dto, replies });
  }
  return result;
}
