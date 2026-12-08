"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { authClient } from "@/auth/auth-client";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { acceptInvitationAction } from "@/data/server/membership-actions";
import { routes } from "@/lib/routes";

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      {error && <FormError>{error}</FormError>}
      <Button
        variant="ink"
        size="lg"
        disabled={pending}
        onClick={() => {
          start(async () => {
            // Redirects to the property on success.
            const result = await acceptInvitationAction(invitationId);
            if (!result.ok) setError(result.error);
          });
        }}
      >
        {pending ? "Aceptando…" : "Aceptar invitación"}
      </Button>
    </div>
  );
}

export function SignOutAndContinue({ next }: { next: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="outline"
      size="lg"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void authClient.signOut().then(() => {
          router.replace(routes.signIn(next));
        });
      }}
    >
      Cerrar sesión y cambiar de cuenta
    </Button>
  );
}
