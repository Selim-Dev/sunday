import { Container } from "@/features/marketing/components/primitives";
import { PROOF_LOGOS } from "@/features/marketing/lib/site";
import { cn } from "@/lib/utils";

/** A small abstract mark so each wordmark reads like a real company logo. */
function LogoMark({ i }: { i: number }) {
  const shapes = [
    <circle key="c" cx="9" cy="9" r="7" />,
    <rect key="r" x="2.5" y="2.5" width="13" height="13" rx="3" />,
    <path key="t" d="M9 2l7 13H2L9 2Z" />,
    <path key="d" d="M9 2l7 7-7 7-7-7 7-7Z" />,
  ];
  return (
    <svg viewBox="0 0 18 18" className="size-4 text-foreground/55" fill="currentColor" aria-hidden>
      {shapes[i % shapes.length]}
    </svg>
  );
}

function LogoItem({ name, i }: { name: string; i: number }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5 px-7 text-foreground/55">
      <LogoMark i={i} />
      <span className="font-display text-[1.05rem] font-semibold tracking-tight whitespace-nowrap">
        {name}
      </span>
    </span>
  );
}

export function LogoCloud({
  label = "Trusted by operations, sales, and executive teams across the region",
  className,
}: {
  label?: string;
  className?: string;
}) {
  const row = [...PROOF_LOGOS, ...PROOF_LOGOS];
  return (
    <div className={cn("border-y border-border/60 bg-card/40 py-12", className)}>
      <Container>
        <p className="text-center text-sm font-medium text-muted-foreground">{label}</p>
      </Container>
      <div className="group/marquee marquee-mask mt-8 overflow-hidden">
        <div className="flex w-max animate-marquee items-center [--marquee-duration:48s]">
          {row.map((name, i) => (
            <LogoItem key={`${name}-${i}`} name={name} i={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
