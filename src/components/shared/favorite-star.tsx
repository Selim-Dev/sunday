"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import type { RelatedType } from "@/lib/enums";
import { useFavorites, useToggleFavorite } from "@/features/favorites/hooks/use-favorites";
import { Button } from "@/components/ui/button";

export function FavoriteStar({
  entityType,
  id,
  label,
}: {
  entityType: RelatedType;
  id: string;
  label: string;
}) {
  const t = useT();
  const { data, isLoading } = useFavorites();
  const toggle = useToggleFavorite();
  const active =
    data?.favorites.some((f) => f.entityType === entityType && f.entityId === id) ?? false;

  return (
    <Button
      variant="outline"
      size="icon-sm"
      aria-pressed={active}
      aria-label={t(active ? "favorites.unpin" : "favorites.pin")}
      disabled={isLoading || toggle.isPending}
      onClick={() =>
        toggle.mutate(
          { entityType, entityId: id, label },
          {
            onSuccess: (res) =>
              toast.success(t(res.favorited ? "favorites.pinned" : "favorites.unpinned")),
          },
        )
      }
    >
      <Star className={cn("size-4", active && "fill-accent text-accent")} />
    </Button>
  );
}
