"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Tag, Trash2 } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { cn } from "@/lib/utils";
import { TONE_DOT } from "@/config/status";
import { TAG_COLORS, type TagColor } from "@/features/tags/constants";
import { createTag, deleteTag, updateTag } from "@/features/tags/api/actions";
import type { TagUsageDTO } from "@/features/tags/api/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function ColorSelect({
  value,
  onChange,
  label,
}: {
  value: TagColor;
  onChange: (color: TagColor) => void;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as TagColor)}>
      <SelectTrigger className="w-32 shrink-0" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {TAG_COLORS.map((color) => (
          <SelectItem key={color} value={color}>
            <span className={cn("size-2.5 shrink-0 rounded-full", TONE_DOT[color])} aria-hidden />
            {humanize(color)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TagRow({ tag }: { tag: TagUsageDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(tag.name);

  function commitName() {
    const next = name.trim();
    if (!next || next === tag.name) {
      setName(tag.name);
      return;
    }
    start(async () => {
      const res = await updateTag({ id: tag.id, patch: { name: next } });
      if (!res.ok) {
        toast.error(res.error);
        setName(tag.name);
        return;
      }
      toast.success(t("tags.updated"));
      router.refresh();
    });
  }

  function commitColor(color: TagColor) {
    start(async () => {
      const res = await updateTag({ id: tag.id, patch: { color } });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(t("tags.updated"));
      router.refresh();
    });
  }

  return (
    <li className="flex items-center gap-2">
      <span
        className={cn("size-2.5 shrink-0 rounded-full", TONE_DOT[tag.color as TagColor])}
        aria-hidden
      />
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commitName}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        disabled={pending}
        aria-label={t("common.name")}
        className="h-8 min-w-0 flex-1 text-sm"
      />
      <ColorSelect value={tag.color as TagColor} onChange={commitColor} label={t("tags.color")} />
      <span className="text-muted-foreground tabular shrink-0 text-xs">
        {t("tags.usage").replace("{count}", String(tag.usage))}
      </span>
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={pending}
              aria-label={t("tags.deleteTitle")}
              className="text-muted-foreground hover:text-destructive shrink-0"
            />
          }
        >
          <Trash2 className="size-4" aria-hidden />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("tags.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("tags.deleteConfirm")
                .replace("{name}", tag.name)
                .replace("{count}", String(tag.usage))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await deleteTag({ id: tag.id });
                  if (!res.ok) {
                    toast.error(res.error);
                    return;
                  }
                  toast.success(t("tags.deleted"));
                  router.refresh();
                })
              }
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

function NewTagRow() {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [color, setColor] = useState<TagColor>("steel");

  function add() {
    const trimmed = name.trim();
    if (!trimmed) return;
    start(async () => {
      const res = await createTag({ name: trimmed, color });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(t("common.saved"));
      setName("");
      setColor("steel");
      router.refresh();
    });
  }

  return (
    <div className="border-border flex items-center gap-2 border-t pt-3">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        placeholder={t("tags.newPlaceholder")}
        aria-label={t("tags.addTag")}
        className="h-8 min-w-0 flex-1 text-sm"
      />
      <ColorSelect value={color} onChange={setColor} label={t("tags.color")} />
      <Button size="sm" variant="outline" onClick={add} disabled={pending || !name.trim()}>
        <Plus className="size-4" aria-hidden />
        {pending ? t("common.saving") : t("tags.addTag")}
      </Button>
    </div>
  );
}

export function TagsAdminCard({ tags }: { tags: TagUsageDTO[] }) {
  const t = useT();
  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
          {t("tags.adminTitle")}
        </span>
        <p className="text-muted-foreground text-xs">{t("tags.adminHint")}</p>
        {tags.length === 0 ? (
          <div className="text-muted-foreground flex items-center gap-2 py-2 text-sm">
            <Tag className="size-4 shrink-0" aria-hidden />
            <span>{t("tags.none")}</span>
          </div>
        ) : (
          <ul className="space-y-2">
            {tags.map((tag) => (
              <TagRow key={tag.id} tag={tag} />
            ))}
          </ul>
        )}
        <NewTagRow />
      </CardContent>
    </Card>
  );
}
