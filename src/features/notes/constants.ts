/** Client-safe note collaboration constants — shared by the Mongoose schema, zod, and UI. */

export const REACTION_EMOJIS = ["👍", "✅", "🎉", "❤️", "👀", "😅"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export const REPLY_COLLAPSE_THRESHOLD = 3;
