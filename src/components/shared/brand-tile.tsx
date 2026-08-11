import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The Sunday sun mark on its own — transparent line art, so it reads the same
 * on the ivory workspace, the midnight sidebar, and a sunken empty-state tile.
 *
 * Size it via `className` (e.g. `size-9`, `size-12`).
 */
export function BrandTile({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/sunday-mark.png"
      alt=""
      width={512}
      height={512}
      draggable={false}
      aria-hidden="true"
      className={cn("size-9 shrink-0 object-contain select-none", className)}
    />
  );
}
