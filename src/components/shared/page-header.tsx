import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Optional toolbar row (filters, tabs) rendered under the title. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("border-border bg-card border-b", className)}>
      <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-foreground text-[22px] leading-tight font-semibold">
            {title}
          </h1>
          {description && (
            <p className="text-muted-foreground text-sm">{description}</p>
          )}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
      {children && <div className="px-6 pb-4">{children}</div>}
    </div>
  );
}

export function PageBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("p-6", className)}>{children}</div>;
}
