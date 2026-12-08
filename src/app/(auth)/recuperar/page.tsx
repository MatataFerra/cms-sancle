import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/auth-ui";
import { ForgotPasswordForm } from "@/features/auth/password-forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Recuperar contraseña"
        subtitle="Te mandamos un enlace para elegir una nueva."
      />
      <ForgotPasswordForm />
    </>
  );
}
