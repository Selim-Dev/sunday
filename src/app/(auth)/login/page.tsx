import { redirect } from "next/navigation";
import { Check, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/server/session";
import { getDictionary, getLocale } from "@/lib/i18n";
import { LoginForm } from "@/features/auth/components/login-form";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");

  const dict = getDictionary(await getLocale());
  const year = new Date().getFullYear();
  const features = [dict.auth.feature1, dict.auth.feature2, dict.auth.feature3];

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      {/* ── Brand showcase (midnight chrome) ───────────────────────────── */}
      <aside className="bg-primary-deep relative hidden overflow-hidden lg:flex lg:flex-col">
        {/* layered atmosphere */}
        <div className="from-primary via-primary to-primary-deep absolute inset-0 bg-gradient-to-br" />
        <div className="bg-grid-faint absolute inset-0" />
        <div className="animate-sunrise-breathe pointer-events-none absolute -bottom-48 start-1/2 size-[48rem] rounded-full bg-[radial-gradient(circle,var(--accent)_0%,transparent_62%)] blur-[110px]" />
        <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.13] mix-blend-overlay" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 xl:p-16">
          {/* lockup */}
          <div className="animate-rise-in flex items-center">
            <BrandLogo variant="inverted" className="h-10" />
          </div>

          {/* headline + value props */}
          <div className="max-w-md space-y-9">
            <div className="space-y-4">
              <p
                className="animate-rise-in text-accent text-xs font-semibold tracking-[0.22em] uppercase"
                style={{ animationDelay: "80ms" }}
              >
                {dict.auth.tagline}
              </p>
              <h2
                className="animate-rise-in font-display text-primary-foreground text-4xl leading-[1.1] font-semibold text-balance xl:text-[2.75rem]"
                style={{ animationDelay: "140ms" }}
              >
                {dict.auth.pitch}
              </h2>
            </div>
            <ul className="space-y-3.5">
              {features.map((feature, i) => (
                <li
                  key={feature}
                  className="animate-rise-in text-primary-foreground/75 flex items-center gap-3 text-sm"
                  style={{ animationDelay: `${220 + i * 80}ms` }}
                >
                  <span className="bg-accent/15 ring-accent/30 flex size-5 shrink-0 items-center justify-center rounded-full ring-1">
                    <Check className="text-accent size-3" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          {/* footer */}
          <div
            className="animate-rise-in text-primary-foreground/40 flex items-center gap-2 text-xs"
            style={{ animationDelay: "480ms" }}
          >
            <ShieldCheck className="size-3.5" />
            <span>
              {dict.auth.secured} · © {year} {dict.app.name}
            </span>
          </div>
        </div>
      </aside>

      {/* ── Sign-in panel (ivory) ──────────────────────────────────────── */}
      <div className="relative flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="absolute end-4 top-4 z-20">
          <LocaleSwitcher />
        </div>
        <div className="w-full max-w-sm">
          {/* mobile lockup (brand panel is hidden < lg) */}
          <div className="animate-rise-in mb-9 flex justify-center lg:hidden">
            <BrandLogo className="h-10" />
          </div>

          <div className="animate-rise-in space-y-1.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              {dict.auth.welcome}
            </h1>
            <p className="text-muted-foreground text-sm">{dict.auth.welcomeSubtitle}</p>
          </div>

          <div className="animate-rise-in mt-8" style={{ animationDelay: "100ms" }}>
            <LoginForm />
          </div>

          <p
            className="animate-rise-in text-muted-foreground/70 mt-10 flex items-center justify-center gap-1.5 text-xs"
            style={{ animationDelay: "220ms" }}
          >
            <ShieldCheck className="size-3.5" />
            {dict.auth.secured}
          </p>
        </div>
      </div>
    </div>
  );
}
