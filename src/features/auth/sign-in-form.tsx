"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { authClient } from "@/auth/auth-client";
import { PasswordField } from "@/components/ui/password-field";
import { Button } from "@/components/ui/button";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { formText } from "@/lib/form";
import { routes } from "@/lib/routes";

import { authErrorMessage, Divider } from "./auth-ui";
import { GoogleButton } from "./google-button";

export function SignInForm({
  next,
  googleEnabled,
  initialError,
}: {
  next: string;
  googleEnabled: boolean;
  initialError: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.email({
      email: formText(form, "email"),
      password: formText(form, "password"),
    });
    if (error) {
      setPending(false);
      setError(authErrorMessage(error));
      return;
    }
    router.replace(next);
    router.refresh();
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
        <Field label="Email">
          <TextInput name="email" type="email" autoComplete="email" required />
        </Field>
        <PasswordField
          label="Contraseña"
          name="password"
          autoComplete="current-password"
          required
        />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending ? "Ingresando…" : "Ingresar"}
        </Button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
        <Link href={routes.forgotPassword()}>¿Olvidaste la contraseña?</Link>
        <Link href={routes.signUp()}>Crear cuenta</Link>
      </div>
    </>
  );
}
