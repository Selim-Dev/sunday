import "server-only";
import { connectDb } from "@/lib/db";
import { Setting } from "@/features/admin/model/setting.model";

/**
 * Admin label overrides for status/stage labels, keyed by the i18n labelKey
 * (e.g. `status.lead.qualified` → "Sales-Qualified"). Stored in a single Setting
 * doc and merged into the client tree by the app layout so `StatusBadge` can prefer
 * an override over the dictionary label. Tones/enum codes stay fixed in code.
 */
export const LABEL_OVERRIDES_KEY = "label.overrides";

export async function getLabelOverrides(): Promise<Record<string, string>> {
  await connectDb();
  const doc = await Setting.findOne({ key: LABEL_OVERRIDES_KEY }).lean();
  return (doc?.value as Record<string, string>) ?? {};
}
