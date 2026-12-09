import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { disabledAt, getAccountOwner } from "@/auth/current-user";
import { Button } from "@/components/ui/button";
import { reactivateAccountAction } from "@/data/server/account-actions";
import { AuthFrame } from "@/features/auth/auth-ui";
import { SignOutButton } from "@/features/account/sign-out-button";
import { todayInArgentina } from "@/lib/dates";
import { formatDateWithYear } from "@/lib/format";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Reactivar tu cuenta" };

/** Where a deactivated account lands after signing in: reactivate it, or leave. */
export default function ReactivatePage() {
  return (
    <AuthFrame>
      <Suspense fallback={<div className="h-[220px] animate-pulse rounded-xl bg-track" />}>
        <Reactivate />
      </Suspense>
    </AuthFrame>
  );
}

async function Reactivate() {
  const user = await getAccountOwner();
  const since = await disabledAt(user.id);
  if (!since) redirect(routes.properties());

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
          Tu cuenta está desactivada
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-3">
          {user.name}, desactivaste tu cuenta el {formatDateWithYear(todayInArgentina(since))}. Tus
          propiedades y datos siguen como los dejaste. ¿Querés reactivarla?
        </p>
      </div>
      <form action={reactivateAccountAction} className="flex flex-col gap-2">
        <Button type="submit" variant="ink" size="lg">
          Reactivar mi cuenta
        </Button>
      </form>
      <SignOutButton />
    </div>
  );
}
