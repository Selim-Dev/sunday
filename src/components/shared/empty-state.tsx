import { cn } from "@/lib/utils";
import { BrandTile } from "./brand-tile";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 px-6 py-16 text-center",
        className,
      )}
    >
      <span className="grid size-16 place-items-center rounded-xl bg-surface-sunken shadow-sm ring-1 ring-border">
        <BrandTile className="size-9" />
      </span>
      <div className="space-y-1.5">
        <h3 className="font-display text-foreground text-base font-semibold tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-muted-foreground mx-auto max-w-sm text-sm leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
