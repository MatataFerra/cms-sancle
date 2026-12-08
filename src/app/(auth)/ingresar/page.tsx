import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { isGoogleEnabled } from "@/auth/auth";
import { getFreshSession } from "@/auth/current-user";
import { AuthFallback, AuthHeading } from "@/features/auth/auth-ui";
import { SignInForm } from "@/features/auth/sign-in-form";
import { safeNextPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Ingresar",
  // The one page meant to be found: the app's front door.
  robots: { index: true, follow: true },
  alternates: { canonical: "/ingresar" },
};

async function SignIn({ searchParams }: { searchParams: PageProps<"/ingresar">["searchParams"] }) {
  const { volver, error } = await searchParams;
  const next = safeNextPath(typeof volver === "string" ? volver : null);
  if (await getFreshSession()) redirect(next);

  return (
    <SignInForm
      next={next}
      googleEnabled={isGoogleEnabled}
      // Set by better-auth when a Google sign-in fails (e.g. email not on the allowlist).
      initialError={
        error ? "No pudimos ingresar con Google. ¿Ese email está habilitado o invitado?" : null
      }
    />
  );
}

export default function SignInPage(props: PageProps<"/ingresar">) {
  return (
    <>
      <AuthHeading title="Ingresar" subtitle="Reservas, gastos y contactos de tus propiedades." />
      <Suspense fallback={<AuthFallback google={isGoogleEnabled} />}>
        <SignIn searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
