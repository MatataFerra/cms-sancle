"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";

import { authClient } from "@/auth/auth-client";
import { INVITATION_HEADER } from "@/auth/invitation-proof";
import { PasswordField } from "@/components/ui/password-field";
import { Button } from "@/components/ui/button";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { throwawayEmailError } from "@/data/server/sign-up-actions";
import { formText } from "@/lib/form";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

import { AuthSent, authErrorMessage, Divider } from "./auth-ui";
import { GoogleButton } from "./google-button";

export function SignUpForm({
  next,
  email,
  invitationKey,
  googleEnabled,
}: {
  next: string;
  email: string | null;
  /** The sign-up key from the emailed link: proves the mailbox, so the server accepts it. */
  invitationKey: string | null;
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
    const { data, error } = await authClient.signUp.email(
      {
        name: formText(form, "name").trim(),
        email,
        password: formText(form, "password"),
        // Where the verification link lands after confirming.
        callbackURL: next,
      },
      { headers: invitationKey ? { [INVITATION_HEADER]: invitationKey } : {} },
    );
    setPending(false);
    if (error) {
      setError(authErrorMessage(error));
      return;
    }
    if (data.token) {
      hardNavigate(next);
    } else {
      setSentTo(email);
    }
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
        Si ese email está habilitado, te llega un enlace para confirmarlo y entrar. Vence en 24
        horas.{" "}
        {invitationKey
          ? "Si no llega, pedile al propietario que te reenvíe la invitación."
          : "Si te invitaron, creá la cuenta desde el enlace del email de invitación."}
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
        <PasswordField
          label="Contraseña"
          hint="Al menos 10 caracteres."
          name="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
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
