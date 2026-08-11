"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { login, type LoginState } from "@/features/auth/api/login";
import { useT } from "@/lib/i18n/provider";
import { ROLE_LABEL_KEYS, type RoleKey } from "@/config/rbac.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-11 rounded-lg bg-surface-sunken ps-10 text-sm focus-visible:bg-card";

// Seeded demo accounts (all share the same password). Hidden by setting
// NEXT_PUBLIC_DEMO_LOGINS="0" for a real production tenant.
const DEMO_PASSWORD = "Password123!";
const DEMO_ACCOUNTS: { roleKey: RoleKey; email: string }[] = [
  { roleKey: "admin", email: "admin@sunnyday.app" },
  { roleKey: "salesManager", email: "manager@sunnyday.app" },
  { roleKey: "salesUser", email: "sara@sunnyday.app" },
  { roleKey: "executive", email: "exec@sunnyday.app" },
  { roleKey: "viewer", email: "viewer@sunnyday.app" },
];
const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO_LOGINS !== "0";

function SubmitButton() {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="group/cta mt-1 h-11 w-full gap-2 text-sm font-semibold shadow-md hover:shadow-lg"
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          {t("auth.signingIn")}
        </>
      ) : (
        <>
          {t("auth.signIn")}
          <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5 rtl:rotate-180 rtl:group-hover/cta:-translate-x-0.5" />
        </>
      )}
    </Button>
  );
}

export function LoginForm() {
  const t = useT();
  const [state, formAction] = useActionState<LoginState, FormData>(login, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const pendingSubmitRef = useRef(false);

  // Auto-submit after a demo account fills the fields (runs once the controlled
  // inputs have committed, so FormData reads the filled values). A ref — not
  // state — carries the intent so we never call setState inside the effect.
  useEffect(() => {
    if (pendingSubmitRef.current) {
      pendingSubmitRef.current = false;
      formRef.current?.requestSubmit();
    }
  }, [email, password]);

  function fillDemo(account: { email: string }) {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setShowPassword(false);
    pendingSubmitRef.current = true;
  }

  return (
    <div className="space-y-6">
      <form ref={formRef} action={formAction} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">{t("auth.email")}</Label>
          <div className="relative">
            <Mail className="text-muted-foreground/70 pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              aria-invalid={Boolean(state?.error)}
              className={fieldClass}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <Link
              href="/forgot-password"
              className="text-muted-foreground hover:text-foreground text-xs transition-colors"
            >
              {t("auth.forgotPassword")}
            </Link>
          </div>
          <div className="relative">
            <Lock className="text-muted-foreground/70 pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-invalid={Boolean(state?.error)}
              className={cn(fieldClass, "pe-10")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={t(showPassword ? "auth.hidePassword" : "auth.showPassword")}
              className="text-muted-foreground/70 hover:text-foreground hover:bg-hover absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md transition-colors"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {state?.error && (
          <div
            role="alert"
            className="bg-destructive/10 text-destructive ring-destructive/15 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ring-1"
          >
            <TriangleAlert className="size-4 shrink-0" />
            {t(state.error)}
          </div>
        )}

        <SubmitButton />
      </form>

      {SHOW_DEMO && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="bg-border h-px flex-1" />
            <span className="text-muted-foreground/70 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide uppercase">
              <Sparkles className="size-3" />
              {t("auth.demoAccounts")}
            </span>
            <span className="bg-border h-px flex-1" />
          </div>
          <p className="text-muted-foreground/70 text-center text-xs">{t("auth.demoHint")}</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                className="border-border bg-card hover:border-accent/50 hover:bg-accent/5 focus-visible:ring-ring rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                {t(ROLE_LABEL_KEYS[account.roleKey])}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
