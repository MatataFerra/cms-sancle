import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { isGoogleEnabled } from "@/auth/auth";
import { getSession } from "@/auth/current-user";
import { findInvitation } from "@/data/server/invitations";
import { AuthFallback, AuthHeading } from "@/features/auth/auth-ui";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Crear cuenta",
  description:
    "Creá tu cuenta en Sancle y administrá las reservas, cobros, gastos y huéspedes de tu alquiler temporario.",
  // Sign-up is open, so it's the second door worth finding (and it's in the sitemap).
  robots: { index: true, follow: true },
  alternates: { canonical: "/registrarse" },
};

async function SignUp({
  searchParams,
}: {
  searchParams: PageProps<"/registrarse">["searchParams"];
}) {
  const { invitacion } = await searchParams;
  const found = typeof invitacion === "string" ? await findInvitation(invitacion) : null;
  // An expired link reveals nothing and can't be used to register.
  const invitation = found?.expired ? null : found;
  const next = invitation ? routes.invitation(invitation.id) : routes.properties();
  if (await getSession()) redirect(next);

  return (
    <>
      {found?.expired && (
        <p className="mb-5 rounded-input bg-warning-bg px-3 py-2.5 text-[13px] text-warning-fg">
          Esta invitación venció. Pedile al propietario que te la reenvíe.
        </p>
      )}
      {invitation && (
        <p className="mb-5 rounded-input bg-net-bg px-3 py-2.5 text-[13px] text-net-fg">
          Te invitaron a <strong>{invitation.propertyNames}</strong>. Creá tu cuenta con este email
          para aceptar.
        </p>
      )}
      <SignUpForm next={next} email={invitation?.email ?? null} googleEnabled={isGoogleEnabled} />
    </>
  );
}

export default function SignUpPage(props: PageProps<"/registrarse">) {
  return (
    <>
      <AuthHeading
        title="Crear cuenta"
        subtitle="Te mandamos un enlace para confirmar tu email y elegir tu contraseña."
      />
      <Suspense fallback={<AuthFallback google={isGoogleEnabled} fields={3} hints={1} links={1} />}>
        <SignUp searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
