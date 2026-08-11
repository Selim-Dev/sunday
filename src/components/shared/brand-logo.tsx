import Image from "next/image";
import { cn } from "@/lib/utils";
import { BrandTile } from "./brand-tile";

/**
 * The full Sunday lockup — sun mark plus wordmark. The wordmark ships in two
 * inks: navy for light surfaces and white for the Midnight sidebar/footer.
 *
 * Height drives the size; the width follows the artwork's aspect ratio.
 */
export function BrandLogo({
  className,
  variant = "default",
  showWordmark = true,
}: {
  className?: string;
  /** "default" for light surfaces, "inverted" for the Midnight sidebar. */
  variant?: "default" | "inverted";
  showWordmark?: boolean;
}) {
  if (!showWordmark) {
    return <BrandTile className={cn("size-9", className)} />;
  }

  return (
    <Image
      src={
        variant === "inverted"
          ? "/brand/sunday-logo-light.png"
          : "/brand/sunday-logo.png"
      }
      alt="Sunday"
      width={960}
      height={188}
      priority
      draggable={false}
      className={cn("h-8 w-auto select-none", className)}
    />
  );
}
