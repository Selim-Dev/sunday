"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/errors";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Inline-editable status/stage cell. Renders a StatusBadge; when editable, clicking it
 * opens a menu that fires `onSelect` (a quick-update mutation). Falls back to a plain
 * badge when the user lacks edit permission. Stops row-click propagation via data-no-row-click.
 */
export function InlineStatusCell({
  entity,
  value,
  options,
  onSelect,
  editable,
}: {
  entity: string;
  value?: string | null;
  options: { value: string; label: string }[];
  onSelect: (value: string) => Promise<ActionResult<unknown>>;
  editable?: boolean;
}) {
  const [pending, start] = useTransition();

  if (!editable) return <StatusBadge entity={entity} value={value} />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-no-row-click
        disabled={pending}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded outline-none transition-opacity duration-150",
          "hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50",
          pending && "opacity-50",
        )}
      >
        <StatusBadge entity={entity} value={value} />
        <ChevronDown className="text-muted-foreground size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" data-no-row-click>
        {options.map((o) => (
          <DropdownMenuItem
            key={o.value}
            disabled={o.value === value || pending}
            onClick={() =>
              start(async () => {
                const res = await onSelect(o.value);
                if (!res.ok) toast.error(res.error);
              })
            }
          >
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
