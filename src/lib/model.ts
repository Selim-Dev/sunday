import "server-only";
import { Schema } from "mongoose";

/** Shared ownership + audit columns applied to every business entity. */
export const auditableFields = {
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  /**
   * Read-only grants layered on top of `ownerId` scope. An @mention adds the
   * mentioned user here so the notification they receive lands on a record they
   * can actually open; writes stay owner-only (see `guard`).
   */
  sharedWithIds: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [], index: true },
  createdById: { type: Schema.Types.ObjectId, ref: "User", required: true },
  updatedById: { type: Schema.Types.ObjectId, ref: "User" },
  isDeleted: { type: Boolean, default: false, index: true },
} as const;

export const baseSchemaOptions = { timestamps: true } as const;

// Polymorphic target types live in client-safe enums; re-exported here for server convenience.
export { RELATED_TYPES, type RelatedType } from "@/lib/enums";
