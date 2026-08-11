import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/session";
import { getDictionary, getLocale } from "@/lib/i18n";
import { BrandTile } from "@/components/shared/brand-tile";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  if (await getSessionUser()) redirect("/dashboard");
  const { token } = await searchParams;
  const dict = getDictionary(await getLocale());

  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandTile className="size-12" />
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {dict.auth.chooseNewPassword}
          </h1>
        </div>
        <Card>
          <CardContent className="pt-6">
            {token ? (
              <ResetPasswordForm token={token} />
            ) : (
              <div className="space-y-4 text-center">
                <p className="text-muted-foreground text-sm">{dict.auth.resetTokenMissing}</p>
                <Button variant="outline" className="w-full" render={<Link href="/forgot-password" />}>
                  {dict.auth.requestNewLink}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
