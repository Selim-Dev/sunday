"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Container } from "@/features/marketing/components/primitives";

type Stat = { value: string; label: string };

/** Splits "8,650" / "98%" / "EN · AR" into an animatable number + suffix/prefix. */
function parseStat(value: string) {
  const match = value.match(/^([^\d]*)([\d,.]+)(.*)$/);
  if (!match) return { animatable: false, num: 0, prefix: "", suffix: value, decimals: 0 };
  const [, prefix, digits, suffix] = match;
  const clean = digits.replace(/,/g, "");
  const num = parseFloat(clean);
  const decimals = clean.includes(".") ? clean.split(".")[1].length : 0;
  return { animatable: true, num, prefix, suffix, decimals };
}

function format(n: number, decimals: number) {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function Counter({ value }: { value: string }) {
  const numRef = useRef<HTMLSpanElement>(null);
  const { animatable, num, prefix, suffix, decimals } = parseStat(value);

  useEffect(() => {
    if (!animatable) return;
    const el = numRef.current;
    if (!el) return;

    // Imperative DOM writes — no React re-render per animation frame.
    const write = (n: number) => {
      el.textContent = format(n, decimals);
    };

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      write(num);
      return;
    }

    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const duration = 1400;
        let start = 0;
        const tick = (t: number) => {
          if (!start) start = t;
          const p = Math.min((t - start) / duration, 1);
          write(num * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [animatable, num, decimals]);

  if (!animatable) return <span className="tabular-nums">{value}</span>;

  return (
    <span className="tabular-nums">
      {prefix}
      <span ref={numRef}>{format(0, decimals)}</span>
      {suffix}
    </span>
  );
}

export function StatBand({
  stats,
  tone = "light",
  className,
}: {
  stats: Stat[];
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      className={cn(
        tone === "dark"
          ? "border-y border-white/10"
          : "border-y border-border/60 bg-card/50",
        className,
      )}
    >
      <Container className="py-14">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p
                className={cn(
                  "font-display text-4xl font-semibold tracking-tight sm:text-5xl",
                  tone === "dark" ? "text-white" : "text-foreground",
                )}
              >
                <Counter value={s.value} />
              </p>
              <p
                className={cn(
                  "mx-auto mt-2.5 max-w-[14rem] text-sm leading-snug",
                  tone === "dark" ? "text-white/60" : "text-muted-foreground",
                )}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
