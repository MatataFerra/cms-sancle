import type { ReactNode } from "react";

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-1.5">
      <h1 className="font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em]">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-ink-3">{subtitle}</p>}
    </div>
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
