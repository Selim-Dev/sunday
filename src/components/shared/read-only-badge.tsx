"use client";

import { Eye } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Badge } from "@/components/ui/badge";

/**
 * Stands in for a record's write actions when the viewer only reached it through
 * a share (an @mention) — the server would reject those actions anyway, so the
 * detail header says why instead of offering buttons that always fail.
 */
export function ReadOnlyBadge() {
  const t = useT();
  return (
    <Badge variant="outline" title={t("common.sharedReadOnly")}>
      <Eye aria-hidden />
      {t("common.sharedWithYou")}
    </Badge>
  );
}
