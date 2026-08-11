"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { z } from "zod";
import type { ActionResult } from "@/lib/errors";
import { toggleFavorite } from "@/features/favorites/api/actions";
import type { toggleFavoriteSchema } from "@/features/favorites/schema";
import type { FavoriteDTO } from "@/features/favorites/types";

export const favoriteKeys = { all: ["favorites"] as const };

async function unwrap<T>(p: Promise<ActionResult<T>>): Promise<T> {
  const res = await p;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function useFavorites() {
  return useQuery({
    queryKey: favoriteKeys.all,
    queryFn: async (): Promise<{ favorites: FavoriteDTO[] }> => {
      const res = await fetch("/api/favorites");
      if (!res.ok) throw new Error("Failed to load favorites");
      return res.json();
    },
    staleTime: 30_000,
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: z.input<typeof toggleFavoriteSchema>) =>
      unwrap(toggleFavorite(input) as Promise<ActionResult<{ favorited: boolean }>>),
    onSuccess: () => qc.invalidateQueries({ queryKey: favoriteKeys.all }),
    onError: (e: Error) => toast.error(e.message),
  });
}
