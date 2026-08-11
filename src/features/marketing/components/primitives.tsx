import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Layout ──────────────────────────────────────────────────────────── */

export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[88rem] px-5 sm:px-8 lg:px-10", className)}>
      {children}
    </div>
  );
}

export function Section({
  className,
  children,
  id,
}: {
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={cn("py-20 sm:py-28", className)}>
      {children}
    </section>
  );
}

/* ── Icon badge (the signature sunrise tile) ─────────────────────────── */

const ICON_BADGE_SIZES = {
  sm: "size-9 rounded-lg [&_svg]:size-4",
  md: "size-11 rounded-xl [&_svg]:size-5",
  lg: "size-14 rounded-2xl [&_svg]:size-6",
} as const;

export function IconBadge({
  icon: Icon,
  size = "md",
  tone = "amber",
  className,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  size?: keyof typeof ICON_BADGE_SIZES;
  tone?: "amber" | "midnight" | "ghost";
  className?: string;
}) {
  const tones = {
    amber:
      "bg-gradient-to-b from-[#fbecd9] to-[#f6ddb8] text-[#c2701f] ring-1 ring-inset ring-[#e8a33d]/30 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]",
    midnight: "bg-primary text-primary-foreground ring-1 ring-inset ring-white/10",
    ghost:
      "bg-[#e8a33d]/12 text-[#e8a33d] ring-1 ring-inset ring-[#e8a33d]/25",
  };
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        ICON_BADGE_SIZES[size],
        tones[tone],
        className,
      )}
    >
      <Icon strokeWidth={1.75} />
    </span>
  );
}

/* ── Eyebrow / kicker ────────────────────────────────────────────────── */

export function Eyebrow({
  children,
  className,
  tone = "light",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide",
        tone === "light"
          ? "border-border/70 bg-card/85 text-foreground/80 shadow-sm"
          : "border-white/15 bg-white/[0.08] text-white/85",
        className,
      )}
    >
      <span className="relative flex size-2 items-center justify-center">
        <span className="absolute inline-flex size-2 rounded-full bg-[#e8763c]/25" />
        <span className="relative inline-flex size-1.5 rounded-full bg-[#e8763c]" />
      </span>
      {children}
    </span>
  );
}

/* ── Tag / pill ──────────────────────────────────────────────────────── */

export function Tag({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-border/70 bg-card px-3 py-1 text-xs font-semibold text-foreground/70",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ── Section header ──────────────────────────────────────────────────── */

export function SectionHeader({
  eyebrow,
  title,
  intro,
  align = "left",
  tone = "light",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" ? "items-center text-center" : "items-start",
        className,
      )}
    >
      {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
      <h2
        className={cn(
          "font-display text-[1.95rem] leading-[1.1] font-semibold tracking-tight text-balance sm:text-4xl lg:text-[2.85rem] lg:leading-[1.06]",
          tone === "dark" ? "text-white" : "text-foreground",
          align === "center" && "max-w-3xl",
        )}
      >
        {title}
      </h2>
      {intro && (
        <p
          className={cn(
            "max-w-2xl text-base leading-relaxed text-pretty sm:text-[1.075rem]",
            tone === "dark" ? "text-white/65" : "text-muted-foreground",
          )}
        >
          {intro}
        </p>
      )}
    </div>
  );
}

/* ── CTA button (renders as a Link) ──────────────────────────────────── */

type CtaVariant = "primary" | "dark" | "ghost" | "ghost-dark";

const ctaBase =
  "group relative inline-flex h-12 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring/50";

const ctaVariants: Record<CtaVariant, string> = {
  primary:
    "bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white shadow-[0_10px_28px_-10px_rgba(223,106,43,0.6)] ring-1 ring-inset ring-white/25 hover:shadow-[0_16px_38px_-12px_rgba(223,106,43,0.72)] hover:brightness-[1.05] active:translate-y-px",
  dark: "bg-primary text-primary-foreground shadow-md ring-1 ring-inset ring-white/10 hover:bg-primary-deep active:translate-y-px",
  ghost:
    "border border-border/80 bg-card text-foreground shadow-sm hover:bg-secondary/60 hover:shadow-md active:translate-y-px",
  "ghost-dark":
    "border border-white/20 bg-white/[0.08] text-white hover:bg-white/12 active:translate-y-px",
};

export function CtaButton({
  href,
  children,
  variant = "primary",
  withArrow = false,
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: CtaVariant;
  withArrow?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn(ctaBase, ctaVariants[variant], className)}>
      {variant === "primary" && (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent opacity-70" />
      )}
      <span className="relative inline-flex items-center gap-2">
        {children}
        {withArrow && (
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        )}
      </span>
    </Link>
  );
}

/* ── Text link with arrow ────────────────────────────────────────────── */

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-sm font-semibold text-[#df6a2b] transition-colors hover:text-[#c75a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2",
        className,
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
    </Link>
  );
}

/* ── Feature card ────────────────────────────────────────────────────── */

export function FeatureCard({
  icon: Icon,
  title,
  description,
  className,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ring-gradient group relative flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-6 shadow-sm transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]",
        className,
      )}
    >
      <IconBadge icon={Icon} />
      <div className="space-y-2">
        <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/* ── Surface — glass panel used as an illustrative "visual" ───────────── */

export function Surface({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_34px_80px_-44px_rgba(11,27,43,0.55)]",
        className,
      )}
    >
      {title && (
        <div className="flex items-center justify-between border-b border-border/60 px-6 py-3.5">
          <p className="font-display text-sm font-semibold text-foreground">{title}</p>
          <span className="flex gap-1">
            <span className="size-2 rounded-full bg-[#e8763c]/70" />
            <span className="size-2 rounded-full bg-[#e8a33d]/60" />
            <span className="size-2 rounded-full bg-border" />
          </span>
        </div>
      )}
      <div className={cn(title ? "p-6" : "p-6")}>{children}</div>
    </div>
  );
}

/** Back-compat alias used by earlier pages. */
export function GlassPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return <Surface title={title}>{children}</Surface>;
}

/* ── Split feature (text + checklist beside a visual) ─────────────────── */

export function FeatureSplit({
  eyebrow,
  title,
  intro,
  points,
  visual,
  reverse = false,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  points: string[];
  visual: React.ReactNode;
  reverse?: boolean;
}) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <div className={cn(reverse && "lg:order-2")}>
        <SectionHeader eyebrow={eyebrow} title={title} intro={intro} />
        <ul className="mt-8 space-y-4">
          {points.map((p) => (
            <CheckItem key={p}>{p}</CheckItem>
          ))}
        </ul>
      </div>
      <div className={cn("relative", reverse && "lg:order-1")}>
        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(circle_at_50%_18%,rgba(232,151,78,0.18),transparent_64%)] blur-2xl" />
        {visual}
      </div>
    </div>
  );
}

/* ── Checklist (amber ticks) ─────────────────────────────────────────── */

export function CheckItem({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <li
      className={cn(
        "flex items-start gap-3 text-sm leading-relaxed",
        tone === "dark" ? "text-white/75" : "text-foreground/80",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ring-1",
          tone === "dark"
            ? "bg-[#e8a33d]/15 ring-[#e8a33d]/35"
            : "bg-[#fbecd9] ring-[#e8a33d]/30",
        )}
      >
        <svg viewBox="0 0 12 12" className="size-3 text-[#c2701f]" fill="none">
          <path
            d="M2.5 6.2L4.7 8.5L9.5 3.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>{children}</span>
    </li>
  );
}

/* ── Quote / testimonial card ────────────────────────────────────────── */

export function QuoteCard({
  quote,
  name,
  role,
  initials,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  initials: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "flex h-full flex-col justify-between rounded-2xl border border-border/60 bg-card p-7 shadow-sm",
        className,
      )}
    >
      <svg viewBox="0 0 32 24" className="h-6 w-8 text-[#e8a33d]" fill="currentColor" aria-hidden>
        <path d="M0 24V13.2C0 5.9 4.5 1 12 0l1.2 3.5C8.8 4.8 6.6 7.3 6.4 11H12v13H0Zm18.8 0V13.2C18.8 5.9 23.3 1 30.8 0L32 3.5c-4.4 1.3-6.6 3.8-6.8 7.5H32v13H18.8Z" />
      </svg>
      <blockquote className="mt-5 text-[0.975rem] leading-relaxed text-foreground/85">
        “{quote}”
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-border/60 pt-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials}
        </span>
        <span>
          <span className="block text-sm font-semibold text-foreground">{name}</span>
          <span className="block text-xs text-muted-foreground">{role}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/* ── Section divider (hairline with sunrise node) ────────────────────── */

export function SectionDivider() {
  return (
    <div className="mx-auto flex max-w-[88rem] items-center gap-4 px-5 sm:px-8 lg:px-10">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border" />
      <span className="size-1.5 rounded-full bg-[#e8a33d]/60" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border" />
    </div>
  );
}
