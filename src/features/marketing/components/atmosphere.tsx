import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, Eyebrow, CtaButton } from "./primitives";
import { Reveal } from "./reveal";

/**
 * Warm "sunrise aurora" backdrop used behind hero sections — peach glow on the
 * leading edge fading to a cool sky tint on the trailing edge, over ivory.
 */
export function HeroAtmosphere({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#fbf1e7] via-[#fbfaf7] to-[#eef3f8]" />
      <div className="bg-grid-faint absolute inset-0 opacity-70" />
      {/* Static glow layers — rasterized once, never animated (cheap to composite). */}
      <div className="absolute -top-44 -left-32 size-[46rem] rounded-full bg-[radial-gradient(circle,rgba(232,151,78,0.28)_0%,transparent_60%)] blur-[72px]" />
      <div className="absolute -top-28 right-0 size-[42rem] rounded-full bg-[radial-gradient(circle,rgba(59,126,161,0.16)_0%,transparent_62%)] blur-[72px]" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-b from-transparent to-background" />
    </div>
  );
}

/** Small trust chip used under hero CTAs. */
function HeroChip({ children }: { children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/85 px-3 py-1.5 text-xs font-medium text-foreground/75 shadow-sm">
      <span className="flex size-3.5 items-center justify-center rounded-full bg-[#fbecd9] ring-1 ring-[#e8a33d]/30 ring-inset">
        <Check className="size-2.5 text-[#c2701f]" strokeWidth={3} />
      </span>
      {children}
    </li>
  );
}

/**
 * Premium hero for interior marketing pages.
 * - With `media`: a confident split hero (copy + product visual) — the default
 *   for content pages and the most enterprise-grade layout.
 * - Without `media`: a refined centered hero.
 */
export function PageHero({
  eyebrow,
  title,
  intro,
  primary,
  secondary,
  highlights,
  media,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  highlights?: string[];
  media?: React.ReactNode;
}) {
  const ctas = (primary || secondary) && (
    <div className="mt-9 flex flex-wrap items-center gap-3">
      {primary && (
        <CtaButton href={primary.href} withArrow>
          {primary.label}
        </CtaButton>
      )}
      {secondary && (
        <CtaButton href={secondary.href} variant="ghost">
          {secondary.label}
        </CtaButton>
      )}
    </div>
  );

  const chips = highlights && highlights.length > 0 && (
    <ul className="mt-8 flex flex-wrap gap-2.5">
      {highlights.map((h) => (
        <HeroChip key={h}>{h}</HeroChip>
      ))}
    </ul>
  );

  if (!media) {
    return (
      <section className="relative isolate overflow-hidden pt-36 pb-20 sm:pt-44 sm:pb-24">
        <HeroAtmosphere />
        <Container className="flex flex-col items-center text-center">
          <Reveal className="flex flex-col items-center">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="font-display mt-6 max-w-4xl text-[2.6rem] leading-[1.05] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[4rem] lg:leading-[1.03]">
              {title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
              {intro}
            </p>
            {ctas}
            {highlights && highlights.length > 0 && (
              <ul className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
                {highlights.map((h) => (
                  <HeroChip key={h}>{h}</HeroChip>
                ))}
              </ul>
            )}
          </Reveal>
        </Container>
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-24">
      <HeroAtmosphere />
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_1fr] lg:gap-16">
          <Reveal className="flex flex-col items-start">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="font-display mt-6 text-[2.5rem] leading-[1.05] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.4rem] lg:leading-[1.04]">
              {title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
              {intro}
            </p>
            {ctas}
            {chips}
          </Reveal>

          <Reveal delay={140} className="relative">
            <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[2.75rem] bg-[radial-gradient(circle_at_72%_8%,rgba(232,151,78,0.24),transparent_60%)] blur-2xl" />
            <div className="lg:[&>*]:ml-auto lg:[&>*]:max-w-[34rem]">{media}</div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
