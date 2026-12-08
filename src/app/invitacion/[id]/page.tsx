import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getSession } from "@/auth/current-user";
import { Logo } from "@/components/shell/logo";
import { buttonClass } from "@/components/ui/button";
import { findInvitation } from "@/data/server/invitations";
import { ROLE_LABEL } from "@/domain/property";
import { AuthFallback } from "@/features/auth/auth-ui";
import { AcceptInvitation, SignOutAndContinue } from "@/features/members/accept-invitation";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Invitación" };

async function Invitation({ params }: { params: PageProps<"/invitacion/[id]">["params"] }) {
  const { id } = await params;
  const [invitation, session] = await Promise.all([findInvitation(id), getSession()]);

  if (!invitation || invitation.expired) {
    return (
      <>
        <h1 className="font-display text-[26px] font-extrabold">La invitación no es válida</h1>
        <p className="mt-2 text-sm text-ink-3">
          Venció, ya se usó o fue cancelada. Pedile al propietario que te mande una nueva.
        </p>
      </>
    );
  }

  const intro = (
    <>
      <h1 className="font-display text-[26px] leading-tight font-extrabold">
        Te invitaron a {invitation.propertyNames}
      </h1>
      <p className="mt-2 mb-6 text-sm text-ink-3">
        {invitation.inviterName} te sumó como {ROLE_LABEL[invitation.role].toLowerCase()}
        {invitation.propertyCount > 1 && ` de las ${String(invitation.propertyCount)} propiedades`}.
        La invitación es para <strong className="text-ink">{invitation.email}</strong>.
      </p>
    </>
  );

  if (!session) {
    return (
      <>
        {intro}
        <div className="flex flex-col gap-2">
          <Link
            href={routes.signUp({ invitation: invitation.id })}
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
    <div className="mx-auto flex max-w-[440px] flex-col gap-6 px-4 py-8">
      <Logo />
      <main className="rounded-card border border-line bg-card p-6 sm:p-8">
        <Suspense fallback={<AuthFallback />}>
          <Invitation params={props.params} />
        </Suspense>
      </main>
    </div>
  );
}
