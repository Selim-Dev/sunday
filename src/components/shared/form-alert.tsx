import { AlertCircle, CheckCircle2, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "destructive" | "warning" | "success" | "info";

const TONE: Record<Tone, { cls: string; icon: LucideIcon }> = {
  destructive: { cls: "border-destructive/30 bg-destructive/10 text-destructive", icon: AlertCircle },
  warning: { cls: "border-warning/30 bg-warning/10 text-warning", icon: TriangleAlert },
  success: { cls: "border-success/30 bg-success/10 text-success", icon: CheckCircle2 },
  info: { cls: "border-info/30 bg-info/10 text-info", icon: Info },
};

/**
 * The single inline alert banner used across every form/dialog — one radius,
 * border, icon and tint so error states read consistently everywhere.
 */
export function FormAlert({
  children,
  tone = "destructive",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const { cls, icon: Icon } = TONE[tone];
  return (
    <p
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
        cls,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
