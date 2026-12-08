"use client";

import { useTransition } from "react";

import { setRoleOverride } from "@/data/hooks";
import { resetSampleDataAction, signInAsSampleAdminAction } from "@/data/server/actions";
import { useProperty } from "@/features/property/property-context";
import { authClient } from "@/auth/auth-client";
import { cn } from "@/lib/cn";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

/**
 * Development-only helpers: preview the admin role and restore the sample data in the
 * Neon "dev" branch. Not rendered in production builds.
 */
export function DevToolbar() {
  const { role, user } = useProperty();
  const isSample = user.email.endsWith("@ejemplo.invalid");
  const [resetting, startReset] = useTransition();
  const [switching, startSwitch] = useTransition();
  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card-sm border border-dashed border-line-strong px-4 py-2 text-[13px] text-ink-3">
      <span className="section-label text-ink-4">Desarrollo</span>
      <div role="group" aria-label="Ver como" className="flex items-center gap-1">
        <span className="mr-1">Ver como</span>
        {(
          [
            ["owner", "Propietario"],
            ["admin", "Administrador"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={role === value}
            onClick={() => {
              setRoleOverride(value === "owner" ? null : value);
            }}
            className={cn(
              "h-8 rounded-full px-3 font-semibold",
              role === value ? "bg-ink text-page" : "text-ink-2 hover:bg-hover",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {isSample ? (
        <span className="flex items-center gap-2 sm:ml-auto">
          Sos {user.name}, de ejemplo.
          <button
            type="button"
            onClick={() => {
              void authClient.signOut().then(() => {
                hardNavigate(routes.signIn());
              });
            }}
            className="h-8 rounded-full px-3 font-semibold text-ink-2 hover:bg-hover"
          >
            Salir y volver a tu cuenta
          </button>
        </span>
      ) : (
        <>
          <button
            type="button"
            disabled={switching}
            title="Lucas Ferreyra administra solo el Dúplex San Clemente"
            onClick={() => {
              startSwitch(() => signInAsSampleAdminAction());
            }}
            className="h-8 rounded-full px-3 font-semibold text-ink-2 hover:bg-hover disabled:opacity-50 sm:ml-auto"
          >
            {switching ? "Entrando…" : "Entrar como Lucas (admin de 1 propiedad)"}
          </button>
          <button
            type="button"
            disabled={resetting}
            onClick={() => {
              if (window.confirm("¿Restaurar los datos de ejemplo? Se pierden los cambios.")) {
                startReset(() => resetSampleDataAction());
              }
            }}
            className="h-8 rounded-full px-3 font-semibold text-ink-2 hover:bg-hover disabled:opacity-50"
          >
            {resetting ? "Restaurando…" : "Restaurar datos de ejemplo"}
          </button>
        </>
      )}
    </div>
  );
}
