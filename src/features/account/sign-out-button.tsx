"use client";

import { authClient } from "@/auth/auth-client";
import { Button } from "@/components/ui/button";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

export function SignOutButton() {
  return (
    <Button
      variant="ghost"
      size="lg"
      onClick={() => {
        void authClient.signOut().then(() => {
          hardNavigate(routes.signIn());
        });
      }}
    >
      Salir sin reactivar
    </Button>
  );
}
