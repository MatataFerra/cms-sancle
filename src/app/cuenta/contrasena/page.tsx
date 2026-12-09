import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { buttonClass } from "@/components/ui/button";
import { findPasswordChange } from "@/auth/password-change";
import { AuthFrame } from "@/features/auth/auth-ui";
import { ConfirmPasswordChange } from "@/features/account/confirm-password-change";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Confirmar cambio de contraseña",
  // The code is in the URL: don't send it to anyone in a Referer header.
  referrer: "no-referrer",
};

/** Where the emailed link lands. Signed out, the proxy sends you to sign in and back. */
export default function ConfirmPasswordChangePage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  return (
    <AuthFrame>
      <Suspense fallback={<div className="h-[200px] animate-pulse rounded-xl bg-track" />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Confirm({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  const { codigo } = await searchParams;
  const code = typeof codigo === "string" ? codigo : "";
  const user = await getCurrentUser();
  const valid = (await findPasswordChange(user.id, code)) !== null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
          {valid ? "Confirmá el cambio de contraseña" : "Este enlace ya no sirve"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-3">
          {valid
            ? `${user.name}, pediste cambiar la contraseña de ${user.email}. Si fuiste vos, confirmalo.`
            : "Venció, ya se usó o es de otra cuenta. Si todavía querés cambiar tu contraseña, pedilo de nuevo desde tu cuenta."}
        </p>
      </div>
      {valid ? (
        <ConfirmPasswordChange code={code} />
      ) : (
        <Link href={routes.account()} className={buttonClass({ variant: "ink", size: "lg" })}>
          Ir a tu cuenta
        </Link>
      )}
    </div>
  );
}
