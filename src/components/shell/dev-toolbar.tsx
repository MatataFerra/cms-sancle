"use client";

import { resetLocalData, setRoleOverride } from "@/data/hooks";
import { useProperty } from "@/features/property/property-context";
import { cn } from "@/lib/cn";

/**
 * Development-only helpers for the local-data stage: preview the admin role and restore
 * the sample data. Not rendered in production builds.
 */
export function DevToolbar() {
  const { role } = useProperty();
  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card-sm border border-dashed border-line-strong px-4 py-2 text-[13px] text-ink-3">
      <span className="section-label text-ink-4">Datos locales</span>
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
      <button
        type="button"
        onClick={() => {
          if (window.confirm("¿Restaurar los datos de ejemplo? Se pierden los cambios locales.")) {
            resetLocalData();
          }
        }}
        className="h-8 rounded-full px-3 font-semibold text-ink-2 hover:bg-hover sm:ml-auto"
      >
        Restaurar datos de ejemplo
      </button>
    </div>
  );
}
