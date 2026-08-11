import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Home, LayoutDashboard } from "lucide-react";
import { getDictionary, getDir, getLocale } from "@/lib/i18n";
import { getSessionUser } from "@/server/session";
import { BrandLogo } from "@/components/shared/brand-logo";
import { GoBackButton } from "@/components/shared/go-back-button";

export const metadata: Metadata = {
  title: "404 — Page not found · Sunnyday Workspace",
};

export default async function NotFound() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const dir = getDir(locale);
  const t = dict.notFound;

  // Send signed-in members back into the workspace; show the public landing to
  // everyone else. The popular-destinations rail only makes sense once inside.
  const loggedIn = Boolean(await getSessionUser());
  const year = new Date().getFullYear();

  const popular = loggedIn
    ? [
        { href: "/dashboard", label: dict.nav.dashboard },
        { href: "/leads", label: dict.nav.leads },
        { href: "/opportunities", label: dict.nav.opportunities },
        { href: "/tasks", label: dict.nav.tasks },
      ]
    : [];

  const PrimaryIcon = loggedIn ? LayoutDashboard : Home;

  return (
    <main dir={dir} className="bg-primary-deep relative min-h-svh overflow-hidden">
      {/* Layered midnight atmosphere — the same recipe as the auth brand panel. */}
      <div className="from-primary via-primary to-primary-deep absolute inset-0 bg-gradient-to-br" />
      <div className="bg-grid-faint absolute inset-0" />
      <div className="animate-sunrise-breathe pointer-events-none absolute -top-48 start-1/2 size-[46rem] rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_62%)] blur-[120px]" />
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay" />

      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-4xl flex-col px-6 py-10 sm:px-10">
        {/* Brand lockup */}
        <Link
          href="/"
          className="animate-rise-in inline-flex w-fit items-center gap-3"
        >
          <BrandLogo variant="inverted" className="h-9" />
        </Link>

        {/* Centered hero */}
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p
            className="animate-rise-in text-gradient-sunrise font-display text-[6.5rem] leading-none font-bold tracking-tighter sm:text-[10rem]"
            style={{ animationDelay: "60ms" }}
          >
            404
          </p>

          <p
            className="animate-rise-in text-accent mt-3 text-xs font-semibold tracking-[0.24em] uppercase"
            style={{ animationDelay: "120ms" }}
          >
            {t.eyebrow}
          </p>
          <h1
            className="animate-rise-in font-display text-primary-foreground mt-3 max-w-xl text-3xl font-semibold text-balance sm:text-4xl"
            style={{ animationDelay: "180ms" }}
          >
            {t.title}
          </h1>
          <p
            className="animate-rise-in text-primary-foreground/65 mt-4 max-w-md text-sm leading-relaxed text-balance sm:text-base"
            style={{ animationDelay: "240ms" }}
          >
            {t.subtitle}
          </p>

          {/* Primary + secondary actions */}
          <div
            className="animate-rise-in mt-9 flex flex-col items-center gap-3 sm:flex-row"
            style={{ animationDelay: "300ms" }}
          >
            <Link
              href={loggedIn ? "/dashboard" : "/"}
              className="group bg-accent text-accent-foreground inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold shadow-[0_12px_34px_-12px_rgba(232,163,61,0.65)] transition-all hover:bg-accent/90 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            >
              <PrimaryIcon className="size-4" />
              {loggedIn ? t.dashboard : t.home}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </Link>
            <GoBackButton label={t.back} />
          </div>

          {/* Popular destinations (signed-in only) */}
          {popular.length > 0 && (
            <div
              className="animate-rise-in mt-12 w-full max-w-md"
              style={{ animationDelay: "380ms" }}
            >
              <div className="text-primary-foreground/35 flex items-center gap-3">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-medium tracking-[0.18em] uppercase">
                  {t.popular}
                </span>
                <span className="h-px flex-1 bg-white/10" />
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {popular.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="text-primary-foreground/75 hover:text-primary-foreground rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-accent/40 hover:bg-white/5"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <p
          className="animate-rise-in text-primary-foreground/40 mt-8 text-center text-xs"
          style={{ animationDelay: "460ms" }}
        >
          © {year} {dict.app.name} · {dict.auth.secured}
        </p>
      </div>
    </main>
  );
}
