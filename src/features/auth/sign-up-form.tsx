"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";

import { authClient } from "@/auth/auth-client";
import { Button } from "@/components/ui/button";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { throwawayEmailError } from "@/data/server/sign-up-actions";
import { formText } from "@/lib/form";
import { routes } from "@/lib/routes";

import { AuthSent, authErrorMessage, Divider } from "./auth-ui";
import { GoogleButton } from "./google-button";

export function SignUpForm({
  next,
  email,
  googleEnabled,
}: {
  next: string;
  email: string | null;
  googleEnabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const email = formText(form, "email");
    const throwaway = await throwawayEmailError(email);
    if (throwaway) {
      setPending(false);
      setError(throwaway);
      return;
    }
    const { error } = await authClient.signUp.email({
      name: formText(form, "name").trim(),
      email,
      // The password is chosen after confirming the email, so only the mailbox owner picks it.
      // better-auth needs one to create the account; this one is discarded on confirmation.
      password: throwawayPassword(),
      // The confirmation link signs you in and lands on "Elegí tu contraseña", then `next`.
      callbackURL: routes.choosePassword(next),
    });
    setPending(false);
    if (error) {
      setError(authErrorMessage(error));
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <AuthSent
        email={sentTo}
        onRetry={
          email === null
            ? () => {
                setSentTo(null);
              }
            : undefined
        }
      >
        Te llega un enlace para confirmar tu email y elegir tu contraseña. Vence en 24 horas. Si no
        lo ves, revisá el correo no deseado.
      </AuthSent>
    );
  }

  return (
    <>
      {googleEnabled && (
        <>
          <GoogleButton next={next} />
          <Divider />
        </>
      )}
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
        <Field label="Nombre y apellido">
          <TextInput name="name" autoComplete="name" required maxLength={80} />
        </Field>
        <Field label="Email">
          <TextInput
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={email ?? undefined}
            readOnly={email !== null}
          />
        </Field>
        {error && <FormError>{error}</FormError>}
        <p className="text-[13px] leading-relaxed text-ink-3">
          Al crear tu cuenta aceptás los{" "}
          <Link href={routes.terms()} target="_blank">
            Términos y condiciones
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </Link>{" "}
          y la{" "}
          <Link href={routes.privacy()} target="_blank">
            Política de privacidad
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </Link>
          .
        </p>
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending ? "Creando cuenta…" : "Crear cuenta"}
        </Button>
      </form>
      <p className="mt-5 text-sm text-ink-3">
        ¿Ya tenés cuenta? <Link href={routes.signIn(next)}>Ingresá</Link>
      </p>
    </>
  );
}

/** A random password nobody knows, for the account until its owner confirms the email. */
function throwawayPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
