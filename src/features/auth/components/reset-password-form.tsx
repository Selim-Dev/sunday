"use client";

import { useState } from "react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { resetPassword, type ResetState } from "@/features/auth/api/password-reset";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fieldClass = "h-11 rounded-lg bg-card ps-10 text-sm shadow-sm";

function SubmitButton() {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <Button type="submit" size="lg" disabled={pending} className="group/cta h-11 w-full gap-2 font-semibold">
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {t("auth.setNewPassword")}
      {!pending && <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5 rtl:rotate-180" />}
    </Button>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useT();
  const [state, formAction] = useActionState<ResetState, FormData>(resetPassword, undefined);
  const [show, setShow] = useState(false);

  if (state?.ok) {
    return (
      <div className="space-y-4 text-center">
        <div className="bg-success/10 ring-success/20 mx-auto flex size-12 items-center justify-center rounded-full ring-1">
          <CheckCircle2 className="text-success size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold">{t("auth.passwordUpdated")}</h2>
          <p className="text-muted-foreground text-sm">{t("auth.passwordUpdatedBody")}</p>
        </div>
        <Button className="w-full" render={<Link href="/login" />}>
          {t("auth.continueToSignIn")}
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <div className="space-y-2">
        <Label htmlFor="password">{t("auth.newPassword")}</Label>
        <div className="relative">
          <Lock className="text-muted-foreground/70 pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
          <Input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="••••••••"
            className={cn(fieldClass, "pe-10")}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
            className="text-muted-foreground/70 hover:text-foreground hover:bg-muted absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md transition-colors"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p className="text-muted-foreground text-xs">{t("auth.passwordHint")}</p>
      </div>
      {state?.error && <p className="text-destructive text-sm">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}
