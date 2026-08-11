"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bookmark, ChevronDown, Pencil, Plus, Share2, Star, Trash2, Users } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/errors";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createSavedView,
  deleteSavedView,
  renameSavedView,
  setSavedViewDefault,
  setSavedViewShared,
} from "@/features/views/api/actions";
import type { SavedViewDTO } from "@/features/views/api/queries";

const ROW_BUTTON_CLASS =
  "cursor-pointer rounded p-1 outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50";

export function SavedViewsMenu({ module }: { module: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const isAdmin = useCan("admin", "manageSettings");
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [renameTarget, setRenameTarget] = useState<SavedViewDTO | null>(null);
  const [renameName, setRenameName] = useState("");
  const [renaming, setRenaming] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["saved-views", module],
    queryFn: async (): Promise<{ views: SavedViewDTO[] }> => {
      const res = await fetch(`/api/saved-views?module=${module}`);
      if (!res.ok) return { views: [] };
      return res.json();
    },
    enabled: menuOpen,
  });
  const views = data?.views ?? [];

  // Default auto-apply: once per mount (Clear-all won't re-trigger), and only
  // when the URL carries no explicit params — never clobber a shared/typed URL.
  const appliedRef = useRef(false);
  useEffect(() => {
    if (appliedRef.current || !data) return;
    appliedRef.current = true;
    if (searchParams.toString() !== "") return;
    const def = data.views.find((v) => v.isDefault && v.isMine && v.query);
    if (def) router.replace(`${pathname}?${def.query}`, { scroll: false });
  }, [data, searchParams, pathname, router]);

  function apply(query: string) {
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  async function run(promise: Promise<ActionResult<{ id: string }>>, successMsg?: string) {
    const res = await promise;
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    if (successMsg) toast.success(successMsg);
    qc.invalidateQueries({ queryKey: ["saved-views", module] });
    return true;
  }

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    const ok = await run(
      createSavedView({ module, name: name.trim(), query: searchParams.toString() }),
      t("common.saved"),
    );
    setSaving(false);
    if (ok) {
      setName("");
      setSaveOpen(false);
    }
  }

  async function rename() {
    if (!renameTarget || !renameName.trim()) return;
    setRenaming(true);
    const ok = await run(
      renameSavedView({ id: renameTarget.id, name: renameName.trim() }),
      t("views.renamed"),
    );
    setRenaming(false);
    if (ok) setRenameTarget(null);
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
          <Bookmark className="size-4" />
          {t("views.views")}
          <ChevronDown className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuLabel>{t("views.savedViews")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {isLoading ? (
            <div className="text-muted-foreground px-2 py-1.5 text-xs">{t("common.loading")}</div>
          ) : views.length === 0 ? (
            <div className="text-muted-foreground px-2 py-1.5 text-xs">{t("views.none")}</div>
          ) : (
            views.map((v) => {
              const canManage = v.isMine || isAdmin;
              return (
                <div key={v.id} className="group/view flex items-center">
                  <DropdownMenuItem className="min-w-0 flex-1" onClick={() => apply(v.query)}>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate">{v.name}</span>
                        {v.isShared && (
                          <span className="text-muted-foreground border-border shrink-0 rounded-full border px-1.5 text-[10px]">
                            {t("views.sharedBadge")}
                          </span>
                        )}
                      </span>
                      {v.isShared && !v.isMine && v.ownerName && (
                        <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                          <Users className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">
                            {t("views.sharedBy").replace("{name}", v.ownerName)}
                          </span>
                        </span>
                      )}
                    </span>
                  </DropdownMenuItem>
                  <div className="me-1 flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/view:opacity-100 focus-within:opacity-100">
                    {v.isMine && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          run(
                            setSavedViewDefault({ id: v.id, isDefault: !v.isDefault }),
                            t("views.updated"),
                          );
                        }}
                        className={cn(
                          ROW_BUTTON_CLASS,
                          v.isDefault
                            ? "text-accent"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                        aria-pressed={v.isDefault}
                        aria-label={v.isDefault ? t("views.unsetDefault") : t("views.setDefault")}
                      >
                        <Star className={cn("size-3.5", v.isDefault && "fill-accent")} />
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          run(
                            setSavedViewShared({ id: v.id, isShared: !v.isShared }),
                            t("views.updated"),
                          );
                        }}
                        className={cn(
                          ROW_BUTTON_CLASS,
                          v.isShared
                            ? "text-amber-ink"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                        aria-pressed={v.isShared}
                        aria-label={v.isShared ? t("views.unshare") : t("views.share")}
                      >
                        <Share2 className="size-3.5" />
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setMenuOpen(false);
                          setRenameName(v.name);
                          setRenameTarget(v);
                        }}
                        className={cn(
                          ROW_BUTTON_CLASS,
                          "text-muted-foreground hover:text-foreground",
                        )}
                        aria-label={t("views.rename")}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          run(deleteSavedView({ id: v.id }));
                        }}
                        className={cn(
                          ROW_BUTTON_CLASS,
                          "text-muted-foreground hover:text-destructive",
                        )}
                        aria-label={t("common.delete")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setSaveOpen(true)}>
            <Plus className="size-4" />
            {t("views.saveCurrent")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("views.saveCurrent")}</DialogTitle>
          </DialogHeader>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("views.namePlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
            autoFocus
          />
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("common.cancel")}</DialogClose>
            <Button onClick={save} disabled={saving || !name.trim()}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("views.renameTitle")}</DialogTitle>
          </DialogHeader>
          <Input
            value={renameName}
            onChange={(e) => setRenameName(e.target.value)}
            placeholder={t("views.namePlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") rename();
            }}
            autoFocus
          />
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("common.cancel")}</DialogClose>
            <Button onClick={rename} disabled={renaming || !renameName.trim()}>
              {renaming ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
