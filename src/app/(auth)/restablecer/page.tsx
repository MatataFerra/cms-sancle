import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthFallback, AuthHeading } from "@/features/auth/auth-ui";
import { ResetPasswordForm } from "@/features/auth/password-forms";

export const metadata: Metadata = { title: "Contraseña nueva" };

async function Reset({
  searchParams,
}: {
  searchParams: PageProps<"/restablecer">["searchParams"];
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : null} />;
}

export default function ResetPasswordPage(props: PageProps<"/restablecer">) {
  return (
    <>
      <AuthHeading title="Contraseña nueva" />
      <Suspense fallback={<AuthFallback fields={1} hints={1} links={1} />}>
        <Reset searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
