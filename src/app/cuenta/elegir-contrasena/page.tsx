import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { credentialHash } from "@/auth/password-change";
import { AuthFrame } from "@/features/auth/auth-ui";
import { ChoosePassword } from "@/features/account/choose-password";
import { safeNextPath } from "@/lib/routes";

export const metadata: Metadata = { title: "Elegí tu contraseña" };

/** Where the email confirmation link lands, already signed in: the account picks its password. */
export default function ChoosePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string | string[] }>;
}) {
  return (
    <AuthFrame>
      <Suspense fallback={<div className="h-[260px] animate-pulse rounded-xl bg-track" />}>
        <Choose searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Choose({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  const { volver } = await searchParams;
  const next = safeNextPath(typeof volver === "string" ? volver : null);
  const user = await getCurrentUser();
  // Opened again after choosing one (or a Google account that already has one): move on.
  if (await credentialHash(user.id)) redirect(next);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
          Elegí tu contraseña
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-3">
          {user.name}, confirmaste {user.email}. Elegí la contraseña con la que vas a ingresar.
        </p>
      </div>
      <ChoosePassword next={next} />
    </div>
  );
}
