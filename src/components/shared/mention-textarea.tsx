"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { initials } from "@/lib/format";
import {
  MAX_MENTIONS,
  MENTION_BODY_MAX,
  encodeMentions,
  normalizeMentionName,
  parseMentions,
  removeMention,
  stripMentions,
} from "@/lib/mentions";
import { useSessionUser } from "@/components/providers/session-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";

type Trigger = { start: number; query: string };
type UserOption = { id: string; label: string };

/**
 * Textarea with @mention autocomplete: portaled listbox under the field + chip preview.
 *
 * `value` is the token form (`@[Name](id)`) the server stores, but the textarea shows
 * — and every caret offset below is measured against — the stripped `@Name` form; ids
 * are plumbing and have no business being visible while someone types. Edits are
 * re-encoded through `encodeMentions` on the way back out.
 */
export function MentionTextarea({
  value,
  onChange,
  placeholder,
  rows = 2,
  disabled,
  maxLength = MENTION_BODY_MAX,
  id,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedby,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  maxLength?: number;
  id?: string;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const t = useT();
  const me = useSessionUser();
  const listboxId = useId();
  const hintId = useId();

  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const triggerRef = useRef<Trigger | null>(null);
  const composingRef = useRef(false);
  const suppressedStartRef = useRef<number | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = trigger !== null;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["options", "/api/users/options"],
    queryFn: async (): Promise<{ options: UserOption[] }> => {
      const res = await fetch("/api/users/options");
      if (!res.ok) throw new Error("Failed to load options");
      return res.json();
    },
    staleTime: 60_000,
    enabled: open,
  });
  const options = useMemo(() => data?.options ?? [], [data]);

  const query = trigger?.query.toLowerCase() ?? "";
  const filtered = useMemo(
    () =>
      options
        .filter((o) => o.id !== me.userId && o.label.toLowerCase().includes(query))
        .slice(0, 8),
    [options, me.userId, query],
  );
  const safeIndex = filtered.length ? Math.min(activeIndex, filtered.length - 1) : 0;

  const uniqueMentions = useMemo(() => {
    const seen = new Set<string>();
    const out: { name: string; userId: string }[] = [];
    for (const s of parseMentions(value)) {
      if (s.kind === "mention" && !seen.has(s.userId)) {
        seen.add(s.userId);
        out.push({ name: s.name, userId: s.userId });
      }
    }
    return out;
  }, [value]);
  const atCap = uniqueMentions.length >= MAX_MENTIONS;

  const display = useMemo(() => stripMentions(value), [value]);
  const idsByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of uniqueMentions) if (!map.has(m.name)) map.set(m.name, m.userId);
    return map;
  }, [uniqueMentions]);

  /**
   * Re-encodes edited display text and pushes it up. `extra` carries the pick that
   * isn't in `value` yet. Returns false when the token form would blow the cap —
   * the display text is shorter than what gets stored, so the textarea's own
   * maxLength can't be trusted to enforce it.
   */
  const commit = useCallback(
    (nextDisplay: string, extra?: { name: string; userId: string }) => {
      const map = extra ? new Map(idsByName).set(extra.name, extra.userId) : idsByName;
      const next = encodeMentions(nextDisplay, map);
      if (next.length > maxLength) return false;
      onChange(next);
      return true;
    },
    [idsByName, maxLength, onChange],
  );

  const close = useCallback(() => {
    triggerRef.current = null;
    setTrigger(null);
    setPos(null);
  }, []);

  // '@' at a word start (start-of-text or after whitespace), no whitespace/'@' in the query.
  const detect = useCallback((el: HTMLTextAreaElement) => {
    if (composingRef.current) return;
    const caret = el.selectionStart ?? el.value.length;
    const m = /(^|\s)@([^\s@]*)$/.exec(el.value.slice(0, caret));
    const prev = triggerRef.current;
    if (m) {
      const start = caret - m[2].length - 1;
      if (suppressedStartRef.current === start) {
        triggerRef.current = null;
        setTrigger(null);
        return;
      }
      suppressedStartRef.current = null;
      if (!prev || prev.start !== start || prev.query !== m[2]) {
        triggerRef.current = { start, query: m[2] };
        setTrigger(triggerRef.current);
        if (!prev || prev.query !== m[2]) setActiveIndex(0);
      }
    } else {
      suppressedStartRef.current = null;
      triggerRef.current = null;
      setTrigger(null);
    }
  }, []);

  useEffect(
    () => () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    },
    [],
  );

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const el = textareaRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setPos({ top: r.bottom + 4, left: r.left, width: r.width });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { capture: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, { capture: true });
    };
  }, [open, value, filtered.length]);

  function select(option: UserOption) {
    const el = textareaRef.current;
    if (!el || !trigger) return;
    const caret = el.selectionStart ?? el.value.length;
    const name = normalizeMentionName(option.label);
    const inserted = `@${name} `;
    const nextDisplay = display.slice(0, trigger.start) + inserted + display.slice(caret);
    const p = trigger.start + inserted.length;
    close();
    if (!commit(nextDisplay, { name, userId: option.id })) return;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(p, p);
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!open || composingRef.current || e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!filtered.length || atCap) return;
      const delta = e.key === "ArrowDown" ? 1 : -1;
      const next = (safeIndex + delta + filtered.length) % filtered.length;
      setActiveIndex(next);
      document.getElementById(`${listboxId}-opt-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" || e.key === "Tab") {
      // Only capture the key when there is something to select — otherwise
      // Enter must still insert a newline and Tab must still move focus.
      if (atCap || !filtered.length) return;
      e.preventDefault();
      select(filtered[safeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      suppressedStartRef.current = trigger?.start ?? null;
      close();
    }
  }

  function handleBlur() {
    blurTimerRef.current = setTimeout(close, 100);
  }

  function handleFocus(e: React.FocusEvent<HTMLTextAreaElement>) {
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    detect(e.currentTarget);
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <Textarea
        ref={textareaRef}
        id={id}
        value={display}
        rows={rows}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => {
          commit(e.target.value);
          detect(e.target);
        }}
        onSelect={(e) => detect(e.currentTarget)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false;
          detect(e.currentTarget);
        }}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && filtered.length ? `${listboxId}-opt-${safeIndex}` : undefined
        }
        aria-invalid={ariaInvalid}
        aria-describedby={[hintId, ariaDescribedby].filter(Boolean).join(" ")}
      />
      <p id={hintId} className="text-muted-foreground text-[11px]">
        {t("mentions.hint")}
      </p>
      {uniqueMentions.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label={t("mentions.title")}>
          {uniqueMentions.map((m) => (
            <span
              key={m.userId}
              className="bg-selected text-amber-ink inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium"
            >
              @{m.name}
              <button
                type="button"
                onClick={() => onChange(removeMention(value, m.userId))}
                aria-label={`${t("mentions.remove")} ${m.name}`}
                className="hover:text-foreground focus-visible:ring-ring/50 rounded-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {open &&
        pos &&
        createPortal(
          <div
            role="listbox"
            id={listboxId}
            aria-label={t("mentions.suggestions")}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width }}
            className="bg-popover text-popover-foreground ring-foreground/10 animate-in fade-in-0 zoom-in-95 z-50 max-h-60 overflow-y-auto rounded-lg p-1 text-sm shadow-lg ring-1 duration-100"
          >
            {atCap ? (
              <p className="text-muted-foreground px-2 py-1.5">{t("mentions.limitReached")}</p>
            ) : isLoading ? (
              <div className="space-y-1" aria-busy="true" aria-live="polite">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="shimmer h-7 w-full rounded-md" />
                ))}
                <span className="sr-only">{t("common.loading")}</span>
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center gap-2 px-3 py-4 text-center">
                <p className="text-muted-foreground text-xs" role="alert">
                  {t("common.errorLoading")}
                </p>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    refetch();
                  }}
                  className="text-amber-ink hover:bg-hover focus-visible:ring-ring/50 cursor-pointer rounded-md px-2 py-1 text-xs font-medium outline-none transition-colors duration-150 focus-visible:ring-3"
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-muted-foreground px-2 py-1.5">{t("mentions.noUsers")}</p>
            ) : (
              filtered.map((o, i) => (
                <div
                  key={o.id}
                  role="option"
                  id={`${listboxId}-opt-${i}`}
                  aria-selected={i === safeIndex}
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    select(o);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 transition-colors duration-150",
                    i === safeIndex && "bg-selected text-amber-ink",
                  )}
                >
                  <Avatar className="size-5">
                    <AvatarFallback className="bg-surface-sunken text-muted-foreground text-[9px]">
                      {initials(o.label)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{o.label}</span>
                </div>
              ))
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
