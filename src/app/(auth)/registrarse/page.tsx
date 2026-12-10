import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { isGoogleEnabled } from "@/auth/auth";
import { getSession } from "@/auth/current-user";
import { findInvitation } from "@/data/server/invitations";
import { AuthFallback, AuthHeading } from "@/features/auth/auth-ui";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Crear cuenta" };

async function SignUp({
  searchParams,
}: {
  searchParams: PageProps<"/registrarse">["searchParams"];
}) {
  const { invitacion, clave } = await searchParams;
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
      <SignUpForm
        next={next}
        email={invitation?.email ?? null}
        invitationKey={invitation && typeof clave === "string" ? clave : null}
        googleEnabled={isGoogleEnabled}
      />
    </>
  );
}

export default function SignUpPage(props: PageProps<"/registrarse">) {
  return (
    <>
      <AuthHeading
        title="Crear cuenta"
        subtitle="El registro está cerrado: solo para emails habilitados o invitados."
      />
      <Suspense fallback={<AuthFallback google={isGoogleEnabled} fields={3} hints={1} links={1} />}>
        <SignUp searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
