import { cn } from "@/lib/utils";
import { TONE_CLASS, type Tone } from "@/config/status";

export type TagLite = { id: string; name: string; color: string };

export function TagChips({ tags, className }: { tags?: TagLite[]; className?: string }) {
  if (!tags || tags.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {tags.map((tag) => (
        <span
          key={tag.id}
          className={cn(
            "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150",
            TONE_CLASS[(tag.color as Tone) ?? "steel"] ?? TONE_CLASS.steel,
          )}
        >
          {tag.name}
        </span>
      ))}
    </div>
  );
}
