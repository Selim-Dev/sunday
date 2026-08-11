import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/session";
import { getDictionary, getLocale } from "@/lib/i18n";
import { BrandTile } from "@/components/shared/brand-tile";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { Card, CardContent } from "@/components/ui/card";

export default async function ForgotPasswordPage() {
  if (await getSessionUser()) redirect("/dashboard");
  const dict = getDictionary(await getLocale());

  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandTile className="size-12" />
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              {dict.auth.forgotPassword}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">{dict.auth.forgotSubtitle}</p>
          </div>
        </div>
        <Card>
          <CardContent className="pt-6">
            <ForgotPasswordForm />
          </CardContent>
        </Card>
        <p className="text-muted-foreground/70 text-center text-xs">
          {dict.auth.rememberedIt}{" "}
          <Link href="/login" className="text-foreground hover:underline">
            {dict.auth.signIn}
          </Link>
        </p>
      </div>
    </div>
  );
}
