"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { User } from "@/features/auth/model/user.model";
import { PasswordResetToken } from "@/features/auth/model/password-reset-token.model";
import { sendPasswordResetEmail } from "@/services/email-service";

const passwordPolicy = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export type ForgotState = { sent?: boolean; error?: string } | undefined;
export type ResetState = { ok?: boolean; error?: string } | undefined;

/** Public: request a reset link. Always reports success to avoid email enumeration. */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  if (!z.string().email().safeParse(email).success) return { error: "Enter a valid email address" };

  await connectDb();
  const user = await User.findOne({ email, isActive: true }).select("name email").lean<{
    _id: Types.ObjectId;
    name: string;
    email: string;
  }>();

  if (user) {
    // Lightweight throttle: cap reset emails per account to mitigate email-bombing and
    // quota abuse (no external rate-limit infra). Still always reports success.
    const recent = await PasswordResetToken.countDocuments({
      userId: user._id,
      createdAt: { $gt: new Date(Date.now() - 15 * 60 * 1000) },
    });
    if (recent < 3) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      await PasswordResetToken.create({
        userId: user._id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      await sendPasswordResetEmail({ name: user.name, email: user.email, rawToken });
    }
  }
  return { sent: true };
}

/** Public: complete a reset given a valid, unused, unexpired token. */
export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");

  const parsed = z.object({ token: z.string().min(1), password: passwordPolicy }).safeParse({ token, password });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return { error: fieldErrors.password?.[0] ?? "Invalid request" };
  }

  await connectDb();
  const record = await PasswordResetToken.findOne({
    tokenHash: hashToken(token),
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });
  if (!record) return { error: "This reset link is invalid or has expired. Request a new one." };

  const user = await User.findById(record.userId);
  if (!user || !user.isActive) return { error: "Account not found or inactive." };

  user.passwordHash = await bcrypt.hash(password, 10);
  user.passwordChangedAt = new Date();
  await user.save();
  record.usedAt = new Date();
  await record.save();
  // Burn every other outstanding reset token for this user (single-use across links).
  // Note: active JWT login sessions are stateless and expire within SESSION_MAX_AGE;
  // passwordChangedAt records the event for audit and future enforcement.
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } },
  );

  await writeAudit({
    userId: String(user._id),
    userName: user.name,
    action: "update",
    entityType: "User",
    entityId: String(user._id),
    entityName: user.name,
    after: { password: "reset via email" },
  });

  return { ok: true };
}
