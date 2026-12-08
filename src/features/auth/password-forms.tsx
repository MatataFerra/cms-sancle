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

import { authErrorMessage } from "./auth-ui";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = formText(new FormData(event.currentTarget), "email");
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/restablecer" });
    setPending(false);
    if (error) setError(authErrorMessage(error));
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <p role="status" className="text-sm text-ink-2">
        Si <strong>{sentTo}</strong> tiene una cuenta, te llega un mail con un enlace para elegir
        una contraseña nueva. Vence en 1 hora.
      </p>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
      <Field label="Email">
        <TextInput name="email" type="email" autoComplete="email" required />
      </Field>
      {error && <FormError>{error}</FormError>}
      <Button type="submit" variant="ink" size="lg" disabled={pending}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </Button>
      <Link href={routes.signIn()} className="text-sm">
        Volver a ingresar
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(
    token ? null : "El enlace no es válido o venció. Pedí uno nuevo.",
  );
  const [pending, setPending] = useState(false);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const newPassword = formText(new FormData(event.currentTarget), "password");
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword, token });
    if (error) {
      setPending(false);
      setError(authErrorMessage(error));
      return;
    }
    router.replace(routes.signIn());
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
      <PasswordField
        label="Contraseña nueva"
        hint="Al menos 10 caracteres."
        name="password"
        autoComplete="new-password"
        minLength={10}
        required
        disabled={!token}
      />
      {error && <FormError>{error}</FormError>}
      <Button type="submit" variant="ink" size="lg" disabled={pending || !token}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </Button>
      {!token && (
        <Link href={routes.forgotPassword()} className="text-sm">
          Pedir un enlace nuevo
        </Link>
      )}
    </form>
  );
}
