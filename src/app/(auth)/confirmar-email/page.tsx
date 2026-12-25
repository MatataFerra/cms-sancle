import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { readConfirmation } from "@/auth/confirm-email";
import { getSession } from "@/auth/current-user";
import { buttonClass } from "@/components/ui/button";
import { AuthFallback, AuthHeading } from "@/features/auth/auth-ui";
import { ConfirmEmail } from "@/features/auth/confirm-email";
import { routes, safeNextPath } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Confirmá tu email",
  // The token is in the URL: don't send it to anyone in a Referer header.
  referrer: "no-referrer",
};

/** Where the emailed confirmation link lands. Nothing changes until the button is tapped. */
export default function ConfirmEmailPage(props: PageProps<"/confirmar-email">) {
  return (
    <Suspense fallback={<AuthFallback head fields={0} links={0} />}>
      <Confirm searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Confirm({
  searchParams,
}: {
  searchParams: PageProps<"/confirmar-email">["searchParams"];
}) {
  // `callbackURL`: links sent before this screen existed (see redirects in next.config.ts).
  const { token, volver, callbackURL } = await searchParams;
  const target = volver ?? callbackURL;
  const next = safeNextPath(typeof target === "string" ? target : null);
  const pending = typeof token === "string" ? await readConfirmation(token) : null;
  const current = (await getSession())?.user.email ?? null;

  if (typeof token !== "string" || !pending) {
    return (
      <>
        <AuthHeading
          title="Este enlace ya no sirve"
          subtitle="Venció o está incompleto. Registrate de nuevo con el mismo email y te mandamos otro."
        />
        <Link
          href={routes.signUp()}
          className={buttonClass({ variant: "ink", size: "lg", className: "w-full no-underline" })}
        >
          Pedir otro enlace
        </Link>
      </>
    );
  }

  if (pending.confirmed) {
    if (current === pending.email) redirect(next);
    return (
      <>
        <AuthHeading
          title="Este email ya está confirmado"
          subtitle={<Address>{pending.email}</Address>}
        />
        <Link
          href={current ? routes.properties() : routes.signIn()}
          className={buttonClass({ variant: "ink", size: "lg", className: "w-full no-underline" })}
        >
          {current ? "Ir a tus propiedades" : "Ingresar"}
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Confirmá tu email" subtitle={<Address>{pending.email}</Address>} />
      <div className="flex flex-col gap-5">
        {current && current !== pending.email ? (
          <p className="text-sm leading-relaxed text-ink-2">
            Ahora estás en la cuenta <Address>{current}</Address>. Si seguís, salís de esa cuenta y
            entrás a la de arriba. Si no la creaste vos, cerrá esta página.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-ink-2">
            Al confirmar entrás a esta cuenta. Si no la creaste vos, cerrá esta página.
          </p>
        )}
        <ConfirmEmail token={token} next={next} />
      </div>
    </>
  );
}

function Address({ children }: { children: string }) {
  return <strong className="font-semibold wrap-break-word">{children}</strong>;
}
