"use client";

import { useState } from "react";

import { authClient } from "@/auth/auth-client";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function GoogleButton({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void authClient.signIn.social({
          provider: "google",
          callbackURL: next,
          errorCallbackURL: "/ingresar",
        });
      }}
      className={cn(buttonClass({ variant: "outline", size: "lg" }), "w-full gap-2.5")}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
        <path
          fill="#4285F4"
          d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.8 3.3-8.1Z"
        />
        <path
          fill="#34A853"
          d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.8 14c-.2-.7-.4-1.3-.4-2s.1-1.4.4-2V7.1H2.1A11 11 0 0 0 1 12c0 1.8.4 3.4 1.1 4.9L5.8 14Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1L5.8 10c.9-2.7 3.3-4.6 6.2-4.6Z"
        />
      </svg>
      {pending ? "Abriendo Google…" : "Continuar con Google"}
    </button>
  );
}
