import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ACCESS_SCOPES, PERMISSION_ACTIONS, ROLE_KEYS } from "@/config/rbac.config";

const modulePermissionSchema = new Schema(
  {
    actions: [{ type: String, enum: PERMISSION_ACTIONS }],
    scope: { type: String, enum: ACCESS_SCOPES, default: "own" },
  },
  { _id: false },
);

const roleSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    key: { type: String, enum: ROLE_KEYS, required: true, index: true, unique: true },
    description: String,
    isSystem: { type: Boolean, default: false },
    // permissions: Map<moduleKey, { actions, scope }>
    permissions: { type: Map, of: modulePermissionSchema, default: {} },
  },
  { timestamps: true },
);

export type RoleDoc = InferSchemaType<typeof roleSchema>;

export const Role: Model<RoleDoc> =
  (models.Role as Model<RoleDoc>) ?? model<RoleDoc>("Role", roleSchema);
