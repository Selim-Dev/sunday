"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { recordHref } from "@/lib/routes";
import { useFavorites } from "@/features/favorites/hooks/use-favorites";

export function PinnedItems({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  const { data } = useFavorites();
  const favorites = data?.favorites ?? [];

  if (favorites.length === 0) return null;

  return (
    <div>
      <p className="text-sidebar-foreground/50 mb-1 flex items-center gap-1.5 px-3 text-[11px] font-semibold tracking-wide uppercase">
        <Star className="size-3" />
        {t("nav.pinned")}
      </p>
      <div className="flex flex-col">
        {favorites.map((f) => (
          <Link
            key={f.id}
            href={recordHref(f.entityType, f.entityId) ?? "#"}
            onClick={onNavigate}
            className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
          >
            <span className="truncate">{f.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
