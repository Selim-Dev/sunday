import Link from "next/link";
import { ShieldCheck, Globe, Lock, FileCheck2 } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Container } from "@/features/marketing/components/primitives";
import {
  FOOTER_NAV,
  DEMO_HREF,
  BOOK_HREF,
} from "@/features/marketing/lib/site";

const COMPLIANCE = [
  { icon: ShieldCheck, label: "Role-based access" },
  { icon: FileCheck2, label: "Full audit trail" },
  { icon: Lock, label: "Secure configuration" },
  { icon: Globe, label: "EN · AR · RTL" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-primary-deep text-primary-foreground">
      <div className="from-primary via-primary-deep to-primary-deep absolute inset-0 bg-gradient-to-b" />
      <div className="bg-grid-faint absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.12)_0%,transparent_62%)] blur-[100px]" />

      <Container className="relative">
        {/* Top: brand + link columns */}
        <div className="grid gap-12 py-16 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
          <div className="space-y-5">
            <BrandLogo variant="inverted" className="h-9" />
            <p className="max-w-xs text-sm leading-relaxed text-white/55">
              The enterprise workspace for teams, customers, workflows, and
              decisions — designed around how your organization actually works.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {COMPLIANCE.map((c) => (
                <span
                  key={c.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[0.7rem] font-medium text-white/60"
                >
                  <c.icon className="size-3 text-[#e8a33d]" />
                  {c.label}
                </span>
              ))}
            </div>
          </div>

          {FOOTER_NAV.map((col) => (
            <div key={col.title} className="space-y-4">
              <h3 className="text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="rounded-sm text-sm text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Mid: quick actions */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 py-7 sm:flex-row sm:items-center">
          <p className="text-sm text-white/60">
            Explore a seeded workspace, or get a guided walkthrough.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={DEMO_HREF}
              className="inline-flex h-10 items-center rounded-full border border-white/20 bg-white/[0.06] px-5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep"
            >
              Open Demo
            </Link>
            <Link
              href={BOOK_HREF}
              className="inline-flex h-10 items-center rounded-full bg-gradient-to-b from-[#f0934e] to-[#df6a2b] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(223,106,43,0.55)] ring-1 ring-inset ring-white/20 transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep"
            >
              Book a Demo
            </Link>
          </div>
        </div>

        {/* Legal bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-8 text-xs text-white/45 sm:flex-row">
          <span>© {year} Sunnyday Workspace. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <Link href="/security" className="rounded-sm transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep">
              Security
            </Link>
            <Link href="/company" className="rounded-sm transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep">
              Company
            </Link>
            <Link href="/resources" className="rounded-sm transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-deep">
              Resources
            </Link>
            <span className="flex items-center gap-1.5">
              <Globe className="size-3.5" />
              English
            </span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
