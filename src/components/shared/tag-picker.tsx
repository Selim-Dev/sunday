"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Plus, Tag as TagIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { TONE_CLASS, type Tone } from "@/config/status";
import { createTag, setRecordTags } from "@/features/tags/api/actions";
import type { TaggableModule } from "@/features/tags/schema";
import { TagChips, type TagLite } from "@/components/shared/tag-chips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function TagPicker({
  module,
  recordId,
  tags,
}: {
  module: TaggableModule;
  recordId: string;
  tags: TagLite[];
}) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<string[]>(tags.map((x) => x.id));

  const { data, isLoading } = useQuery({
    queryKey: ["tags"],
    queryFn: async (): Promise<{ tags: TagLite[] }> => {
      const res = await fetch("/api/tags");
      if (!res.ok) return { tags: [] };
      return res.json();
    },
    enabled: open,
  });
  const all = data?.tags ?? [];

  function persist(next: string[]) {
    const prev = selected;
    setSelected(next);
    start(async () => {
      const res = await setRecordTags({ module, id: recordId, tagIds: next });
      if (!res.ok) {
        // Roll back the optimistic selection so the UI never shows tags that
        // were never persisted.
        setSelected(prev);
        toast.error(res.error);
      } else {
        router.refresh();
      }
    });
  }

  function toggle(id: string) {
    persist(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }

  function addNew() {
    const name = draft.trim();
    if (!name) return;
    start(async () => {
      const res = await createTag({ name, color: "steel" });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setDraft("");
      qc.invalidateQueries({ queryKey: ["tags"] });
      persist([...selected, (res.data as { id: string }).id]);
    });
  }

  const selectedTags = all.length
    ? all.filter((x) => selected.includes(x.id))
    : tags.filter((x) => selected.includes(x.id));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <TagChips tags={selectedTags} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button variant="outline" size="sm" disabled={pending} />}>
          <TagIcon className="size-3.5" />
          {t("tags.edit")}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-60 gap-0 p-2">
          <div className="flex items-center gap-1.5 pb-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("tags.newPlaceholder")}
              aria-label={t("tags.newPlaceholder")}
              className="h-8 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addNew();
                }
              }}
            />
            <Button
              size="icon-sm"
              variant="outline"
              onClick={addNew}
              disabled={!draft.trim() || pending}
              aria-label={t("common.add")}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div
            className="max-h-56 space-y-0.5 overflow-y-auto"
            role="group"
            aria-label={t("tags.tags")}
          >
            {isLoading ? (
              <div className="space-y-1 p-1" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="shimmer h-7 w-full rounded-md" />
                ))}
                <span className="sr-only">{t("common.loading")}</span>
              </div>
            ) : all.length === 0 ? (
              <p className="text-muted-foreground px-1 py-2 text-xs">{t("tags.none")}</p>
            ) : (
              all.map((tag) => {
                const on = selected.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggle(tag.id)}
                    disabled={pending}
                    role="checkbox"
                    aria-checked={on}
                    className="hover:bg-hover flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-start text-sm outline-none transition-colors duration-150 focus-visible:bg-hover focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        (TONE_CLASS[(tag.color as Tone) ?? "steel"] ?? TONE_CLASS.steel).split(" ")[0],
                      )}
                    />
                    <span className="flex-1 truncate">{tag.name}</span>
                    {on && <Check className="text-accent size-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
