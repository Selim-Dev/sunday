"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { TONE_DOT, type Tone } from "@/config/status";

export type KanbanColumnDef = { id: string; title: string; tone?: Tone };

type KanbanBoardProps<T> = {
  columns: KanbanColumnDef[];
  items: T[];
  getItemId: (item: T) => string;
  getItemColumn: (item: T) => string;
  renderCard: (item: T) => React.ReactNode;
  onMove: (itemId: string, toColumn: string) => void;
  renderColumnFooter?: (columnId: string, items: T[]) => React.ReactNode;
};

function Draggable({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        "touch-none rounded-lg outline-none cursor-grab transition-[opacity,box-shadow] duration-150",
        "focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging && "cursor-grabbing opacity-40",
      )}
    >
      {children}
    </div>
  );
}

function Column({
  column,
  count,
  children,
  footer,
}: {
  column: KanbanColumnDef;
  count: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <div className="flex w-72 shrink-0 flex-col">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          {column.tone && (
            <span
              className={cn("size-2 rounded-full", TONE_DOT[column.tone])}
              aria-hidden="true"
            />
          )}
          <span className="text-foreground text-sm font-medium">{column.title}</span>
          <span className="text-muted-foreground tabular text-xs">{count}</span>
        </div>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "bg-surface-sunken flex min-h-32 flex-1 flex-col gap-2 rounded-lg p-2 ring-1 ring-transparent transition-[background-color,box-shadow] duration-150",
          isOver && "bg-selected ring-2 ring-accent/60",
        )}
      >
        {children}
      </div>
      {footer && <div className="px-1 pt-2">{footer}</div>}
    </div>
  );
}

export function KanbanBoard<T>({
  columns,
  items,
  getItemId,
  getItemColumn,
  renderCard,
  onMove,
  renderColumnFooter,
}: KanbanBoardProps<T>) {
  const t = useT();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [activeId, setActiveId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, T[]> = {};
    for (const col of columns) map[col.id] = [];
    for (const item of items) {
      const col = getItemColumn(item);
      (map[col] ??= []).push(item);
    }
    return map;
  }, [columns, items, getItemColumn]);

  const columnTitle = (id: string | null | undefined) =>
    columns.find((c) => c.id === id)?.title ?? "";

  const activeItem = activeId
    ? items.find((i) => getItemId(i) === activeId)
    : undefined;

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const itemId = String(e.active.id);
    const toColumn = e.over ? String(e.over.id) : null;
    if (!toColumn) return;
    const item = items.find((i) => getItemId(i) === itemId);
    if (item && getItemColumn(item) !== toColumn) onMove(itemId, toColumn);
  }

  // Screen-reader announcements for keyboard drag & drop. Composed from already
  // translated column titles + common verbs so no new dictionary keys are needed.
  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const item = items.find((i) => getItemId(i) === String(active.id));
      const from = item ? columnTitle(getItemColumn(item)) : "";
      return `${t("common.board")}: ${from}`;
    },
    onDragOver: ({ over }) =>
      over ? `${t("common.board")}: ${columnTitle(String(over.id))}` : "",
    onDragEnd: ({ over }) =>
      over
        ? `${t("actions.updated")} — ${columnTitle(String(over.id))}`
        : t("common.cancel"),
    onDragCancel: () => t("common.cancel"),
  };

  return (
    <DndContext
      sensors={sensors}
      accessibility={{ announcements }}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex gap-3 overflow-x-auto pb-2">
        {columns.map((col) => (
          <Column
            key={col.id}
            column={col}
            count={grouped[col.id]?.length ?? 0}
            footer={renderColumnFooter?.(col.id, grouped[col.id] ?? [])}
          >
            {(grouped[col.id] ?? []).map((item) => (
              <Draggable key={getItemId(item)} id={getItemId(item)}>
                {renderCard(item)}
              </Draggable>
            ))}
          </Column>
        ))}
      </div>
      <DragOverlay>
        {activeItem ? (
          <div className="cursor-grabbing scale-[1.03] rotate-1 shadow-xl motion-reduce:scale-100 motion-reduce:rotate-0">
            {renderCard(activeItem)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
