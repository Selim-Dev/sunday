"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { MENTION_BODY_MAX, hasInvalidMentionTokens, stripMentions } from "@/lib/mentions";
import { ACTIVITY_TYPES } from "@/lib/enums";
import { recordHref } from "@/lib/routes";
import { RELATED_TYPES } from "@/lib/model";
import { notifyMentions, resolveMentionedUsers } from "@/server/mention-target";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const logActivitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  relatedType: z.enum(RELATED_TYPES),
  relatedId: objectId,
  subject: z.string().trim().optional(),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(MENTION_BODY_MAX, "Description is too long")
    .refine((b) => !hasInvalidMentionTokens(b), "Mentions are invalid — remove and re-insert them"),
});

export const logActivity = action(logActivitySchema, async ({ input, user }) => {
  await guard(user, "activity", "create");
  const mentioned = await resolveMentionedUsers(input.description);
  // Stored token-free — activity feeds render descriptions raw, so plain "@Name" only.
  const cleanDescription = stripMentions(input.description);
  await writeTimeline({
    type: input.type,
    relatedType: input.relatedType,
    relatedId: input.relatedId,
    actorId: user.userId,
    subject: input.subject,
    description: cleanDescription,
    isSystem: false,
  });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Activity",
    entityName: `${input.type} on ${input.relatedType}`,
  });
  await notifyMentions({
    actor: user,
    mentioned,
    body: cleanDescription,
    relatedType: input.relatedType,
    relatedId: input.relatedId,
  });
  const href = recordHref(input.relatedType, input.relatedId);
  if (href) revalidatePath(href);
  return { ok: true };
});
