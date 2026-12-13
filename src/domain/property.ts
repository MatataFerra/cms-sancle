import { z } from "zod";

import { MEMBER_ROLES } from "./permissions";
import { CURRENCIES, GUEST_LIMIT, isClockTime } from "./property-settings";
import { MAX_AMOUNT } from "./vocabulary";

/** "Dúplex San Clemente" → "duplex-san-clemente". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");
}

export const propertyInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Poné un nombre de al menos 2 letras.")
    .max(80, "El nombre es muy largo."),
  description: z
    .string()
    .trim()
    .max(160, "La descripción es muy larga.")
    .nullable()
    .transform((value) => (value === null || value === "" ? null : value)),
});
export type PropertyInput = z.input<typeof propertyInputSchema>;

export const invitationInputSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("El email no es válido.")),
  role: z.enum(MEMBER_ROLES),
});
export type InvitationInput = z.input<typeof invitationInputSchema>;

export const INVITATION_TTL_DAYS = 7;

export const ROLE_LABEL = { owner: "Propietario", admin: "Administrador" } as const;

/** What each role can do, as the invite forms explain it. */
export const ROLE_HINT = {
  owner: "Todo, incluido el resultado del mes y borrar.",
  admin: "Reservas, gastos, contactos y documentos. No ve ingresos ni neto, ni borra.",
} as const;

const seasonMonth = z
  .int("Elegí un mes válido.")
  .min(1, "Elegí un mes válido.")
  .max(12, "Elegí un mes válido.");

const clockTime = (label: string) =>
  z.string().refine(isClockTime, `${label}: elegí una hora válida (HH:MM).`);

export const propertySettingsSchema = z.object({
  currency: z.enum(CURRENCIES),
  checkInTime: clockTime("Entrada"),
  checkOutTime: clockTime("Salida"),
  maxGuests: z
    .int("Máximo de personas: ingresá un número.")
    .min(1, "Tiene que entrar al menos una persona.")
    .max(GUEST_LIMIT, `El máximo posible es de ${String(GUEST_LIMIT)} personas.`),
  suggestedNightlyRate: z.int().min(0).max(MAX_AMOUNT, "La tarifa es muy alta.").nullable(),
  seasonStartMonth: seasonMonth,
  seasonEndMonth: seasonMonth,
});
export type PropertySettingsInput = z.input<typeof propertySettingsSchema>;
