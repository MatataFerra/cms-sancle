import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getSession } from "@/auth/current-user";
import { buttonClass } from "@/components/ui/button";
import { findInvitation } from "@/data/server/invitations";
import { ROLE_LABEL } from "@/domain/property";
import { AuthFallback, AuthFrame, AuthHeading } from "@/features/auth/auth-ui";
import { AcceptInvitation, SignOutAndContinue } from "@/features/members/accept-invitation";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Invitación" };

async function Invitation({
  params,
  searchParams,
}: {
  params: PageProps<"/invitacion/[id]">["params"];
  searchParams: PageProps<"/invitacion/[id]">["searchParams"];
}) {
  const { id } = await params;
  // The sign-up key from the email; the sign-up form needs it to create a password account.
  const { clave } = await searchParams;
  const key = typeof clave === "string" ? clave : null;
  const [invitation, session] = await Promise.all([findInvitation(id), getSession()]);

  // Signing in accepts the invitation (acceptPendingInvitations), so a signed-in visitor
  // landing on a link that's already gone is usually the invitee who just joined.
  if (!invitation && session) redirect(routes.properties());

  if (!invitation || invitation.expired) {
    return (
      <>
        <AuthHeading
          title="La invitación no es válida"
          subtitle="Venció, ya se usó o fue cancelada. Pedile al propietario que te mande una nueva."
        />
        <Link
          href={routes.signIn()}
          className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}
        >
          Volver a ingresar
        </Link>
      </>
    );
  }

  const intro = (
    <>
      <AuthHeading
        title={`Te invitaron a ${invitation.propertyNames}`}
        subtitle={
          <>
            {invitation.inviterName} te sumó como {ROLE_LABEL[invitation.role].toLowerCase()}
            {invitation.propertyCount > 1 &&
              ` de las ${String(invitation.propertyCount)} propiedades`}
            . La invitación es para <strong className="text-ink">{invitation.email}</strong>.
          </>
        }
      />
    </>
  );

  if (!session) {
    return (
      <>
        {intro}
        <div className="flex flex-col gap-2">
          <Link
            href={routes.signUp({ invitation: invitation.id, key })}
            className={buttonClass({ variant: "ink", size: "lg" })}
          >
            Crear cuenta
          </Link>
          <Link
            href={routes.signIn(routes.invitation(invitation.id))}
            className={buttonClass({ variant: "outline", size: "lg" })}
          >
            Ya tengo cuenta
          </Link>
        </div>
      </>
    );
  }

  if (session.user.email.toLowerCase() !== invitation.email) {
    return (
      <>
        {intro}
        <p className="mb-4 rounded-input bg-warning-bg px-3 py-2.5 text-[13px] text-warning-fg">
          Entraste como {session.user.email}. Cerrá sesión e ingresá con {invitation.email}.
        </p>
        <SignOutAndContinue next={routes.invitation(invitation.id)} />
      </>
    );
  }

  return (
    <>
      {intro}
      <AcceptInvitation invitationId={invitation.id} />
    </>
  );
}

export default function InvitationPage(props: PageProps<"/invitacion/[id]">) {
  return (
    <AuthFrame>
      <Suspense fallback={<AuthFallback head fields={0} actions={2} links={0} />}>
        <Invitation params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </AuthFrame>
  );
}
