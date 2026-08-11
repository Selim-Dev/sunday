"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { getRecents, RECENT_ITEMS_EVENT, type RecentItem } from "@/lib/recent-items";

export function RecentItems({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(getRecents());
    sync();
    window.addEventListener(RECENT_ITEMS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_ITEMS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div>
      <p className="text-sidebar-foreground/50 mb-1 flex items-center gap-1.5 px-3 text-[11px] font-semibold tracking-wide uppercase">
        <Clock className="size-3" />
        {t("nav.recent")}
      </p>
      <div className="flex flex-col">
        {items.slice(0, 6).map((r) => (
          <Link
            key={`${r.type}-${r.id}`}
            href={r.href}
            onClick={onNavigate}
            className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
          >
            <span className="truncate">{r.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
