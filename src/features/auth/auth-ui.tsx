import Link from "next/link";
import type { ReactNode } from "react";

import { MailIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { routes } from "@/lib/routes";

/**
 * The frame of every signed-out screen: logo (back to the start) and theme on top, the card
 * centered in what's left of the viewport.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6px)] max-w-[440px] flex-col px-4 py-6 sm:py-8">
      <header className="flex items-center justify-between gap-4">
        <Link
          href={routes.properties()}
          aria-label="Sancle, ir al inicio"
          className="flex items-center gap-3 rounded-logo text-ink no-underline"
        >
          <Logo />
          <span className="font-display text-xl font-extrabold tracking-[-0.02em]">Sancle</span>
        </Link>
        <ThemeToggle />
      </header>
      <div className="flex flex-1 flex-col justify-center py-8">
        <main className="overflow-hidden rounded-card border border-line bg-card p-6 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Title of an auth card, as the head of a ticket (soft tint, dashed tear line, side bites),
 * like the invite form on Equipo.
 */
export function AuthHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="relative -mx-6 -mt-6 mb-6 flex flex-col gap-1.5 bg-net-bg px-6 pt-6 pb-6 sm:-mx-8 sm:-mt-8 sm:mb-7 sm:px-8 sm:pt-8">
      <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
        {title}
      </h1>
      {subtitle && <p className="text-sm leading-relaxed text-net-fg">{subtitle}</p>}
      <span className="absolute inset-x-4 -bottom-px border-t-2 border-dashed border-net-line" />
      <span className="absolute -bottom-[10px] -left-[10px] size-5 rounded-full border border-line bg-page" />
      <span className="absolute -right-[10px] -bottom-[10px] size-5 rounded-full border border-line bg-page" />
    </div>
  );
}

/** "Check your inbox": what was sent, to whom, and a way out. */
export function AuthSent({
  email,
  children,
  onRetry,
}: {
  email: string;
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div role="status" className="flex flex-col gap-5">
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-positive-bg text-positive-fg"
        >
          <MailIcon size={20} />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-ink">Revisá tu mail</p>
          <p className="mt-0.5 truncate text-sm text-ink-3">{email}</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-ink-2">{children}</p>
      <p className="text-[13px] text-ink-4">
        Si no aparece en unos minutos, mirá en spam o promociones.
      </p>
      <div className="flex flex-col gap-2">
        <Link
          href={routes.signIn()}
          className={buttonClass({ variant: "ink", size: "lg", className: "no-underline" })}
        >
          Volver a ingresar
        </Link>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 text-sm font-semibold text-positive-fg"
          >
            Usar otro email
          </button>
        )}
      </div>
    </div>
  );
}

/** Quiet link under a form, back to the sign-in screen. */
export function BackToSignIn() {
  return (
    <Link href={routes.signIn()} className="mt-5 inline-flex min-h-11 items-center text-sm">
      Volver a ingresar
    </Link>
  );
}

export function AuthFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="h-8 w-40 animate-pulse rounded-input bg-track" />
      <div className="h-11 animate-pulse rounded-input bg-track" />
      <div className="h-11 animate-pulse rounded-input bg-track" />
      <div className="h-12 animate-pulse rounded-input bg-track" />
    </div>
  );
}

export function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-ink-4">
      <span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Spanish copy for better-auth error codes. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number }) {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "El email o la contraseña no coinciden.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Ya hay una cuenta con ese email. Ingresá o recuperá la contraseña.";
    case "EMAIL_NOT_VERIFIED":
      return "Primero confirmá tu email: te reenviamos el enlace.";
    case "PASSWORD_TOO_SHORT":
      return "La contraseña tiene que tener al menos 10 caracteres.";
    case "INVALID_TOKEN":
      return "El enlace venció o ya se usó. Pedí uno nuevo.";
    default:
      if (error.status === 429) return "Demasiados intentos. Esperá un minuto y probá de nuevo.";
      // Messages we raise ourselves (allowlist) are already in Spanish.
      if (error.status === 403 && error.message) return error.message;
      return "No pudimos completar el pedido. Probá de nuevo.";
  }
}
