import { cn } from "@/lib/utils";

/**
 * The Sunnyday brand mark — a confident sun rising over a horizon, with a
 * fanned sunburst. Drawn on a square canvas so it tiles cleanly into the
 * BrandTile app-icon and reads at favicon size.
 *
 * - `tone="gradient"` (default): the disc carries the warm sunrise gradient;
 *   use on plain surfaces where the mark stands on its own.
 * - `tone="mono"`: everything inherits `currentColor`; used white-on-amber
 *   inside the BrandTile, or in any single-color context.
 */
export function SunriseMark({
  className,
  withRays = false,
  tone = "gradient",
  gradientId = "sunnyday-sunrise",
}: {
  className?: string;
  withRays?: boolean;
  tone?: "gradient" | "mono";
  gradientId?: string;
}) {
  const isMono = tone === "mono";
  const discFill = isMono ? "currentColor" : `url(#${gradientId})`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={cn(!isMono && "text-foreground", className)}
      aria-hidden="true"
    >
      {!isMono && (
        <defs>
          <linearGradient
            id={gradientId}
            x1="20"
            y1="10"
            x2="20"
            y2="26"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#f8cd84" />
            <stop offset="0.5" stopColor="#ee9f45" />
            <stop offset="1" stopColor="#db5e26" />
          </linearGradient>
        </defs>
      )}

      {/* sunburst rays, fanned over the top hemisphere */}
      {withRays && (
        <g
          stroke={isMono ? "currentColor" : "#ef9f48"}
          strokeWidth="2"
          strokeLinecap="round"
          opacity={isMono ? 0.9 : 1}
        >
          <path d="M20 8.5V5.5" />
          <path d="M25.7 10.4L27.5 8" />
          <path d="M14.3 10.4L12.5 8" />
          <path d="M29.1 15.4L32 14.6" />
          <path d="M10.9 15.4L8 14.6" />
        </g>
      )}

      {/* the sun */}
      <circle cx="20" cy="18" r="7" fill={discFill} />
      {/* specular sheen for depth (gradient tone only) */}
      {!isMono && (
        <ellipse cx="17.4" cy="14.8" rx="2.5" ry="1.7" fill="#ffffff" opacity="0.4" />
      )}

      {/* horizon — a soft full line with a brighter pool beneath the sun */}
      <path
        d="M5 28h30"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity={isMono ? 0.55 : 0.3}
      />
      <path
        d="M13 28h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity={isMono ? 0.9 : 0.65}
      />
    </svg>
  );
}
