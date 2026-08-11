import "server-only";
import { z, type ZodType } from "zod";
import { connectDb } from "@/lib/db";
import { getSessionUser } from "@/server/session";
import {
  ActionError,
  UnauthorizedError,
  fail,
  ok,
  type ActionResult,
} from "@/lib/errors";
import type { SessionUser } from "@/lib/rbac";

export type ActionContext<I> = { input: I; user: SessionUser };

/**
 * Wrap a mutation so every action shares the same pipeline:
 *   connect DB → require session → validate (zod) → run handler → uniform result.
 * The handler performs the RBAC guard, the mutation, and the audit/timeline/notify
 * side-effects. Errors surface as a typed `{ ok: false }` result.
 */
export function action<I, O>(
  schema: ZodType<I>,
  handler: (ctx: ActionContext<I>) => Promise<O>,
) {
  return async (raw: unknown): Promise<ActionResult<O>> => {
    try {
      await connectDb();
      const user = await getSessionUser();
      if (!user) throw new UnauthorizedError();

      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        return fail(
          "Please correct the highlighted fields",
          z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
        );
      }

      const data = await handler({ input: parsed.data, user });
      return ok(data);
    } catch (err) {
      if (err instanceof ActionError) return fail(err.message, err.fieldErrors);
      console.error("[action] unhandled error", err);
      return fail("Something went wrong. Please try again.");
    }
  };
}
