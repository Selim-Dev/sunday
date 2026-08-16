"use client";

import { useEffect, useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  Rows2,
  Rows3,
  Settings2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { PAGE_SIZE_OPTIONS } from "@/config/site";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type BulkActionContext<TData> = {
  selectedIds: string[];
  selectedRows: TData[];
  clear: () => void;
};

export type DataTableProps<TData> = {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  total: number;
  page: number;
  pageSize: number;
  sort?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onParamChange: (key: string, value: string | number | null) => void;
  onRowClick?: (row: TData) => void;
  getRowId?: (row: TData) => string;
  emptyState?: React.ReactNode;
  /** Stable id enabling density + column-visibility persistence and the controls cluster. */
  tableId?: string;
  /** When provided (with getRowId), rows become selectable and this renders the bulk bar. */
  bulkActions?: (ctx: BulkActionContext<TData>) => React.ReactNode;
};

const SELECT_COL = "__select__";

export function DataTable<TData>({
  columns,
  data,
  total,
  page,
  pageSize,
  sort,
  isLoading,
  isError,
  onRetry,
  onParamChange,
  onRowClick,
  getRowId,
  emptyState,
  tableId,
  bulkActions,
}: DataTableProps<TData>) {
  const t = useT();
  const selectable = Boolean(bulkActions && getRowId);

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [compact, setCompact] = useState(false);

  // Restore persisted density + column visibility.
  useEffect(() => {
    if (!tableId) return;
    try {
      const d = localStorage.getItem(`dt:${tableId}:density`);
      if (d) setCompact(d === "compact");
      const c = localStorage.getItem(`dt:${tableId}:cols`);
      if (c) setColumnVisibility(JSON.parse(c) as VisibilityState);
    } catch {
      /* ignore */
    }
  }, [tableId]);

  function persistDensity(next: boolean) {
    setCompact(next);
    if (tableId)
      try {
        localStorage.setItem(`dt:${tableId}:density`, next ? "compact" : "normal");
      } catch {}
  }

  function persistVisibility(next: VisibilityState) {
    setColumnVisibility(next);
    if (tableId)
      try {
        localStorage.setItem(`dt:${tableId}:cols`, JSON.stringify(next));
      } catch {}
  }

  // Clear selection when the visible row set changes (page/filter/sort/search) so a
  // bulk action never operates on a stale, cross-context selection. An inline-edit
  // refetch keeps the same ids, so selection survives that.
  const rowIdsKey = getRowId ? data.map(getRowId).join(",") : "";
  const prevRowIdsKey = useRef(rowIdsKey);
  useEffect(() => {
    if (prevRowIdsKey.current !== rowIdsKey) {
      prevRowIdsKey.current = rowIdsKey;
      setRowSelection({});
    }
  }, [rowIdsKey]);

  const sorting: SortingState = sort
    ? [{ id: sort.replace(/^-/, ""), desc: sort.startsWith("-") }]
    : [];
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const selectionColumn: ColumnDef<TData, unknown> = {
    id: SELECT_COL,
    size: 36,
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <div data-no-row-click className="flex items-center">
        <Checkbox
          aria-label={t("common.selectAll")}
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(Boolean(v))}
        />
      </div>
    ),
    cell: ({ row }) => (
      <div data-no-row-click className="flex items-center">
        <Checkbox
          aria-label={t("common.selectRow")}
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
        />
      </div>
    ),
  };

  const allColumns = selectable ? [selectionColumn, ...columns] : columns;

  const table = useReactTable({
    data,
    columns: allColumns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount,
    enableRowSelection: selectable,
    state: {
      sorting,
      pagination: { pageIndex: page - 1, pageSize },
      rowSelection,
      columnVisibility,
    },
    getRowId,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: (updater) =>
      persistVisibility(typeof updater === "function" ? updater(columnVisibility) : updater),
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      const s = next[0];
      onParamChange("sort", s ? (s.desc ? `-${s.id}` : s.id) : null);
    },
  });

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const colCount = allColumns.length;

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);
  const clearSelection = () => setRowSelection({});

  const hideableColumns = table
    .getAllLeafColumns()
    .filter((c) => c.getCanHide() && c.id !== SELECT_COL);

  const showControls = Boolean(tableId);

  // Subtle bottom shadow on the sticky header once the body is scrolled.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 0);
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="flex flex-col">
      {showControls && (
        <div className="mb-2 flex items-center justify-end gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => persistDensity(!compact)}
            aria-label={t("common.density")}
            title={t("common.density")}
          >
            {compact ? <Rows3 className="size-4" /> : <Rows2 className="size-4" />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t("common.columns")}
                  title={t("common.columns")}
                />
              }
            >
              <Settings2 className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel>{t("common.columns")}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {hideableColumns.map((c) => (
                <DropdownMenuCheckboxItem
                  key={c.id}
                  checked={c.getIsVisible()}
                  onCheckedChange={(v) => c.toggleVisibility(Boolean(v))}
                  onSelect={(e) => e.preventDefault()}
                >
                  <span className="capitalize">{humanize(c.id)}</span>
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <div
        ref={scrollRef}
        className="border-border bg-card max-h-[70vh] overflow-auto rounded-md border"
      >
        <Table>
          <TableHeader
            className={cn(
              "bg-surface-sunken sticky top-0 z-10",
              scrolled && "shadow-sm",
            )}
          >
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      !header.column.getCanSort()
                        ? undefined
                        : sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : "none"
                    }
                    className="text-muted-foreground h-9 text-[11px] font-semibold tracking-wide uppercase"
                    style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isError ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colCount} className="h-48 p-0">
                  <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                    <p className="text-muted-foreground text-sm">{t("common.errorLoading")}</p>
                    {onRetry && (
                      <Button variant="outline" size="sm" onClick={onRetry}>
                        {t("common.retry")}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : isLoading ? (
              Array.from({ length: Math.min(pageSize, 8) }).map((_, i) => (
                <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                  {Array.from({ length: colCount }).map((__, j) => (
                    <TableCell key={`sk-${i}-${j}`} className={compact ? "h-8" : "h-10"}>
                      <Skeleton className="h-4 w-full max-w-[140px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colCount} className="h-64 p-0">
                  {emptyState ?? <EmptyState title={t("common.noResults")} />}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("[data-no-row-click]")) return;
                    onRowClick?.(row.original);
                  }}
                  className={cn(
                    "group/row relative",
                    compact ? "h-8" : "h-10",
                    onRowClick && "cursor-pointer",
                    // Left-edge amber scan indicator: appears on hover and selection.
                    "before:bg-accent before:absolute before:inset-y-0 before:inset-s-0 before:w-0.5 before:opacity-0 before:transition-opacity before:duration-150 hover:before:opacity-100 data-[state=selected]:before:opacity-100",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={compact ? "py-1" : "py-1.5"}
                      // Mirror the header's width so a sized column (e.g. the select
                      // checkbox) resolves identically in both row groups.
                      style={{
                        width:
                          cell.column.getSize() !== 150 ? cell.column.getSize() : undefined,
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="text-muted-foreground flex items-center justify-between gap-4 px-1 py-3 text-sm">
        <div className="font-mono text-xs">
          {from}–{to} {t("common.of")} {total.toLocaleString()}
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-xs">{t("common.rowsPerPage")}</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => onParamChange("pageSize", Number(v))}
            >
              <SelectTrigger size="sm" className="h-7 w-[4.5rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page <= 1 || isLoading}
              onClick={() => onParamChange("page", page - 1)}
              aria-label={t("common.previous")}
            >
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </Button>
            <span className="px-1 font-mono text-xs">
              {page} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page >= pageCount || isLoading}
              onClick={() => onParamChange("page", page + 1)}
              aria-label={t("common.next")}
            >
              <ChevronRight className="size-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>

      {selectable && selectedIds.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
          <div className="border-border bg-popover text-popover-foreground pointer-events-auto flex items-center gap-2 rounded-lg border px-3 py-2 shadow-lg">
            <span role="status" aria-live="polite" className="text-sm font-medium">
              <span className="tabular">{selectedIds.length}</span> {t("common.selected")}
            </span>
            <span className="bg-border h-5 w-px" />
            {bulkActions?.({
              selectedIds,
              selectedRows: table.getSelectedRowModel().rows.map((r) => r.original),
              clear: clearSelection,
            })}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={clearSelection}
              aria-label={t("common.clear")}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
