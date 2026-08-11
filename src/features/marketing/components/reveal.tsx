"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A single shared IntersectionObserver drives every <Reveal> on the page —
 * far cheaper than one observer per element. Each element registers a one-shot
 * callback and is unobserved as soon as it appears.
 */
let sharedObserver: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();

function getObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  if (sharedObserver) return sharedObserver;
  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = callbacks.get(entry.target);
        if (cb) cb();
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
  );
  return sharedObserver;
}

/**
 * Scroll-reveal wrapper — fades + lifts its children into view once.
 * Pairs with the `.reveal` rule in globals.css (reduced-motion is handled there).
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  /** Stagger in milliseconds. */
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = getObserver();
    if (!observer) {
      const t = setTimeout(() => setShown(true), 0);
      return () => clearTimeout(t);
    }

    const reveal = () => {
      setShown(true);
      callbacks.delete(el);
      observer.unobserve(el);
    };
    callbacks.set(el, reveal);
    observer.observe(el);

    return () => {
      callbacks.delete(el);
      observer.unobserve(el);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-shown={shown}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn("reveal", className)}
    >
      {children}
    </div>
  );
}
