"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Reply, SmilePlus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { initials } from "@/lib/format";
import { REACTION_EMOJIS, REPLY_COLLAPSE_THRESHOLD, type ReactionEmoji } from "@/features/notes/constants";
import { createNote, deleteNote, toggleReaction } from "@/features/notes/api/actions";
import type { NoteDTO, NoteReactionSummary } from "@/features/notes/api/queries";
import { useCan, useSessionUser } from "@/components/providers/session-provider";
import { scopeFor } from "@/lib/rbac";
import { EmptyState } from "@/components/shared/empty-state";
import { MentionText } from "@/components/shared/mention-text";
import { MentionTextarea } from "@/components/shared/mention-textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// Dim + hover-reveal on fine pointers; always legible with a ≥32px tap target on touch.
const ACTION_BUTTON =
  "text-muted-foreground/40 focus-visible:ring-ring/50 inline-grid place-items-center rounded-sm transition-colors duration-150 group-hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 [@media(hover:none)]:size-8 [@media(hover:none)]:text-muted-foreground";

/** Optimistically toggle the viewer's reaction, mirroring the server's summarize logic. */
function toggleLocalReaction(
  current: NoteReactionSummary[],
  emoji: ReactionEmoji,
  myName: string,
): NoteReactionSummary[] {
  const existing = current.find((r) => r.emoji === emoji);
  let next: NoteReactionSummary[];
  if (existing?.mine) {
    const count = existing.count - 1;
    next =
      count <= 0
        ? current.filter((r) => r.emoji !== emoji)
        : current.map((r) =>
            r.emoji === emoji
              ? { ...r, count, mine: false, names: r.names.filter((n) => n !== myName) }
              : r,
          );
  } else if (existing) {
    next = current.map((r) =>
      r.emoji === emoji
        ? { ...r, count: r.count + 1, mine: true, names: [...r.names, myName].slice(0, 5) }
        : r,
    );
  } else {
    next = [...current, { emoji, count: 1, mine: true, names: [myName] }];
  }
  // Keep pills in the canonical emoji order.
  return REACTION_EMOJIS.flatMap((e) => next.filter((r) => r.emoji === e));
}

function NoteRow({
  note,
  canCreate,
  canDelete,
  onReply,
  onDelete,
  onReact,
  pickerOpen,
  onPickerOpenChange,
}: {
  note: NoteDTO;
  canCreate: boolean;
  canDelete: boolean;
  onReply?: () => void;
  onDelete: (id: string) => void;
  onReact: (noteId: string, emoji: ReactionEmoji, current: NoteReactionSummary[]) => void;
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const fmt = useFormat();

  if (note.isDeleted) {
    return <p className="text-muted-foreground/70 text-sm italic">{t("notes.removed")}</p>;
  }

  return (
    <div className="group flex gap-2.5">
      <Avatar className="mt-0.5 size-6">
        <AvatarFallback className="bg-surface-sunken text-muted-foreground text-[10px]">
          {initials(note.author?.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{note.author?.name ?? "—"}</span>
          <span className="text-muted-foreground font-mono text-[11px]">
            {fmt.relative(note.createdAt)}
          </span>
          <span className="ms-auto flex items-center gap-1">
            {canCreate && (
              <Popover open={pickerOpen} onOpenChange={onPickerOpenChange}>
                <PopoverTrigger
                  render={
                    <button
                      type="button"
                      className={cn(ACTION_BUTTON, "hover:text-foreground focus-visible:text-foreground")}
                      aria-label={t("notes.addReaction")}
                    />
                  }
                >
                  <SmilePlus className="size-3.5" />
                </PopoverTrigger>
                <PopoverContent className="w-auto p-1">
                  <div className="flex gap-0.5">
                    {REACTION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onReact(note.id, emoji, note.reactions)}
                        className="hover:bg-hover focus-visible:ring-ring/50 size-7 rounded-md text-base transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2"
                        aria-label={emoji}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            {canCreate && onReply && (
              <button
                type="button"
                onClick={onReply}
                className={cn(ACTION_BUTTON, "hover:text-foreground focus-visible:text-foreground")}
                aria-label={t("notes.reply")}
              >
                <Reply className="size-3.5 rtl:-scale-x-100" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(note.id)}
                className={cn(ACTION_BUTTON, "hover:text-destructive focus-visible:text-destructive")}
                aria-label={t("common.delete")}
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </span>
        </div>
        <p className="text-foreground text-sm whitespace-pre-wrap">
          <MentionText body={note.body} />
        </p>
        {note.reactions.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {note.reactions.map((r) => {
              const hidden = r.count - r.names.length;
              const title = hidden > 0 ? `${r.names.join(", ")} +${hidden}` : r.names.join(", ");
              const pillClass = cn(
                "tabular rounded-full border px-1.5 py-px text-xs transition-colors duration-150",
                r.mine
                  ? "bg-accent/15 text-amber-ink border-accent/40"
                  : "bg-surface-sunken text-muted-foreground border-border",
              );
              return canCreate ? (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onReact(note.id, r.emoji as ReactionEmoji, note.reactions)}
                  title={title}
                  aria-pressed={r.mine}
                  className={pillClass}
                >
                  {r.emoji} {r.count}
                </button>
              ) : (
                <span key={r.emoji} title={title} className={pillClass}>
                  {r.emoji} {r.count}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function NotesPanel({
  relatedType,
  relatedId,
  notes,
}: {
  relatedType: string;
  relatedId: string;
  notes: NoteDTO[];
}) {
  const t = useT();
  const router = useRouter();
  const canCreate = useCan("note", "create");
  const me = useSessionUser();
  const canDeleteNote = useCan("note", "delete");
  const noteScope = scopeFor(me.permissions, "note") ?? "own";
  // Own-scope users may delete only notes they authored; elevated scopes may
  // delete any (the server re-checks team membership). Mirrors guard(note,delete).
  const canDelete = (note: NoteDTO) =>
    canDeleteNote && (noteScope !== "own" || note.author?.id === me.userId);
  const [body, setBody] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  // Reactions apply optimistically without a router.refresh(); the next refresh
  // (add/reply/delete) hands us fresh server notes, so drop overrides at that point.
  const [reactionOverrides, setReactionOverrides] = useState<Record<string, NoteReactionSummary[]>>(
    {},
  );
  const [prevNotes, setPrevNotes] = useState(notes);
  if (prevNotes !== notes) {
    setPrevNotes(notes);
    setReactionOverrides({});
  }
  const [pending, start] = useTransition();

  const withReactions = (note: NoteDTO): NoteDTO =>
    reactionOverrides[note.id] ? { ...note, reactions: reactionOverrides[note.id] } : note;

  function add() {
    if (!body.trim()) return;
    start(async () => {
      const res = await createNote({ relatedType, relatedId, body });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBody("");
      router.refresh();
    });
  }

  function addReply(parentNoteId: string) {
    if (!replyBody.trim()) return;
    start(async () => {
      const res = await createNote({ relatedType, relatedId, parentNoteId, body: replyBody });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setReplyBody("");
      setReplyingTo(null);
      router.refresh();
    });
  }

  function remove(id: string) {
    start(async () => {
      const res = await deleteNote({ id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      router.refresh();
    });
  }

  function react(noteId: string, emoji: ReactionEmoji, current: NoteReactionSummary[]) {
    setPickerFor(null);
    // Optimistic: reflect the toggle immediately.
    setReactionOverrides((prev) => ({
      ...prev,
      [noteId]: toggleLocalReaction(current, emoji, me.name),
    }));
    start(async () => {
      const res = await toggleReaction({ noteId, emoji });
      if (!res.ok) {
        toast.error(res.error);
        // Drop this note's override so it reverts to server state. We never
        // restore the captured `current` — a concurrent refresh may have already
        // cleared overrides, and re-applying a stale value would resurrect it.
        setReactionOverrides((prev) => {
          if (!(noteId in prev)) return prev;
          const next = { ...prev };
          delete next[noteId];
          return next;
        });
      }
      // Reconcile with the server either way: confirms the optimistic change and
      // folds in reactions others added concurrently. The prevNotes guard clears
      // the override once the refreshed notes arrive.
      router.refresh();
    });
  }

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      {canCreate && (
        <div className="space-y-2">
          <MentionTextarea
            value={body}
            onChange={setBody}
            placeholder={`${t("common.add")} ${t("common.notes").toLowerCase()}…`}
            rows={2}
          />
          <div className="flex justify-end">
            <Button size="sm" onClick={add} disabled={pending || !body.trim()}>
              {t("common.add")}
            </Button>
          </div>
        </div>
      )}

      {notes.length === 0 && (
        <EmptyState
          className="py-10"
          title={t("notes.emptyTitle")}
          description={t("notes.emptyDescription")}
        />
      )}
      <ul className="space-y-3">
        {notes.map((n) => {
          const isExpanded = expanded.has(n.id);
          const visibleReplies =
            !isExpanded && n.replies.length > REPLY_COLLAPSE_THRESHOLD
              ? n.replies.slice(-REPLY_COLLAPSE_THRESHOLD)
              : n.replies;
          return (
            <li key={n.id}>
              <NoteRow
                note={withReactions(n)}
                canCreate={canCreate}
                canDelete={canDelete(n)}
                onReply={
                  n.isDeleted
                    ? undefined
                    : () => {
                        setReplyingTo(n.id);
                        setReplyBody("");
                      }
                }
                onDelete={remove}
                onReact={react}
                pickerOpen={pickerFor === n.id}
                onPickerOpenChange={(o) => setPickerFor(o ? n.id : null)}
              />
              {n.replies.length > 0 && (
                <ul className="border-border ms-8 mt-2 space-y-3 border-s-2 ps-3">
                  {n.replies.length > REPLY_COLLAPSE_THRESHOLD && (
                    <li>
                      <button
                        type="button"
                        onClick={() => toggleExpanded(n.id)}
                        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 rounded-sm text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2"
                      >
                        {isExpanded
                          ? t("notes.showFewerReplies")
                          : t("notes.showAllReplies").replace("{count}", String(n.replies.length))}
                      </button>
                    </li>
                  )}
                  {visibleReplies.map((r) => (
                    <li key={r.id}>
                      <NoteRow
                        note={withReactions(r)}
                        canCreate={canCreate}
                        canDelete={canDelete(r)}
                        onDelete={remove}
                        onReact={react}
                        pickerOpen={pickerFor === r.id}
                        onPickerOpenChange={(o) => setPickerFor(o ? r.id : null)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {canCreate && replyingTo === n.id && !n.isDeleted && (
                <div className="border-border ms-8 mt-2 space-y-2 border-s-2 ps-3">
                  <MentionTextarea
                    value={replyBody}
                    onChange={setReplyBody}
                    placeholder={t("notes.replyPlaceholder")}
                    rows={1}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyBody("");
                      }}
                    >
                      {t("common.cancel")}
                    </Button>
                    <Button
                      size="xs"
                      onClick={() => addReply(n.id)}
                      disabled={pending || !replyBody.trim()}
                    >
                      {t("common.add")}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
