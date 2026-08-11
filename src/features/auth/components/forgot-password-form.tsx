"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import { requestPasswordReset, type ForgotState } from "@/features/auth/api/password-reset";
import { useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fieldClass = "h-11 rounded-lg bg-card ps-10 text-sm shadow-sm";

function SubmitButton() {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <Button type="submit" size="lg" disabled={pending} className="h-11 w-full gap-2 font-semibold">
      {pending && <Loader2 className="size-4 animate-spin" />}
      {t("auth.sendResetLink")}
    </Button>
  );
}

export function ForgotPasswordForm() {
  const t = useT();
  const [state, formAction] = useActionState<ForgotState, FormData>(requestPasswordReset, undefined);

  if (state?.sent) {
    return (
      <div className="space-y-4 text-center">
        <div className="bg-success/10 ring-success/20 mx-auto flex size-12 items-center justify-center rounded-full ring-1">
          <MailCheck className="text-success size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold">{t("auth.checkInbox")}</h2>
          <p className="text-muted-foreground text-sm">{t("auth.resetLinkSent")}</p>
        </div>
        <Button variant="outline" className="w-full" render={<Link href="/login" />}>
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t("auth.backToSignIn")}
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">{t("auth.email")}</Label>
        <div className="relative">
          <Mail className="text-muted-foreground/70 pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder={t("auth.emailPlaceholder")} className={fieldClass} />
        </div>
      </div>
      {state?.error && <p className="text-destructive text-sm">{state.error}</p>}
      <SubmitButton />
      <Button variant="ghost" className="w-full" render={<Link href="/login" />}>
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("auth.backToSignIn")}
      </Button>
    </form>
  );
}
