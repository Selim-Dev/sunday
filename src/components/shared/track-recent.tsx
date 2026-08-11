"use client";

import { useEffect } from "react";
import { addRecent } from "@/lib/recent-items";
import { recordHref } from "@/lib/routes";

/** Records a detail-page visit into the localStorage "recent items" list. Renders nothing. */
export function TrackRecent({
  type,
  id,
  label,
}: {
  type: string;
  id: string;
  label: string;
}) {
  useEffect(() => {
    const href = recordHref(type, id);
    if (href) addRecent({ type, id, label, href });
  }, [type, id, label]);
  return null;
}
