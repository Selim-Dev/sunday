"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PRIMARY_NAV, DEMO_HREF, BOOK_HREF } from "@/features/marketing/lib/site";
import { CtaButton } from "@/features/marketing/components/primitives";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto w-full max-w-[90rem] px-4 pt-4 sm:px-6 sm:pt-5">
        <nav
          className={cn(
            "flex h-16 items-center justify-between gap-4 rounded-2xl border pr-3 pl-5 transition-all duration-300",
            scrolled
              ? "border-border/70 bg-card/90 shadow-[0_12px_40px_-18px_rgba(11,27,43,0.45)] backdrop-blur-md"
              : "border-white/40 bg-card/75 shadow-[0_8px_30px_-20px_rgba(11,27,43,0.35)] backdrop-blur-md",
          )}
        >
          <Link href="/" className="shrink-0" aria-label="Sunnyday home">
            <BrandLogo />
          </Link>

          {/* Primary nav — plain links */}
          <ul className="hidden items-center gap-0.5 xl:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-[0.82rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2",
                      active
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <Link
              href={DEMO_HREF}
              className="hidden h-10 items-center rounded-full border border-border/70 bg-card px-4 text-sm font-semibold text-foreground shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 sm:inline-flex"
            >
              Open Demo
            </Link>
            <CtaButton href={BOOK_HREF} className="hidden h-10 px-5 sm:inline-flex">
              Book a Demo
            </CtaButton>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-card text-foreground shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 xl:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile sheet — plain links */}
      {open && (
        <div className="fixed inset-0 top-[5.75rem] z-40 xl:hidden">
          <div
            className="absolute inset-0 bg-primary-deep/20 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="animate-rise-in relative mx-4 max-h-[78vh] overflow-y-auto rounded-2xl border border-border/70 bg-card p-3 shadow-xl">
            <ul className="flex flex-col gap-1">
              {PRIMARY_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                      isActive(pathname, item.href)
                        ? "bg-secondary text-foreground"
                        : "text-foreground/80 hover:bg-secondary/70",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
              <Link
                href={DEMO_HREF}
                onClick={() => setOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-full border border-border/70 bg-card text-sm font-semibold text-foreground shadow-sm"
              >
                Open Demo
              </Link>
              <CtaButton href={BOOK_HREF} className="h-11 w-full">
                Book a Demo
              </CtaButton>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
