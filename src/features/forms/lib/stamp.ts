import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";

/**
 * A server-signed render timestamp for the public form's min-fill-time gate.
 * Both the issue time and the check run on the server, so the heuristic never
 * depends on the visitor's device clock (which would false-reject clock-skewed
 * users and let clock-behind bots bypass a raw client timestamp).
 */
function sign(ts: number): string {
  return createHmac("sha256", env.AUTH_SECRET).update(String(ts)).digest("base64url");
}

/** Issue `<ts>.<sig>` for the current server time. */
export function signStamp(): string {
  const ts = Date.now();
  return `${ts}.${sign(ts)}`;
}

/** Return the signed server timestamp if the token is authentic, else null. */
export function verifyStamp(token: unknown): number | null {
  if (typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const tsPart = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const ts = Number(tsPart);
  if (!Number.isFinite(ts)) return null;
  const expected = sign(ts);
  if (sig.length !== expected.length) return null;
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return ts;
}
