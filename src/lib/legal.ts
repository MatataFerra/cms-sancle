/**
 * Who answers for the service in the legal pages (Ley 25.326 asks for identity and address).
 * Client-safe on purpose: no env here, the footer of the auth screens imports it.
 */
export const LEGAL = {
  holder: "Matias Ferraro",
  location: "San Clemente del Tuyú, partido de La Costa, provincia de Buenos Aires",
  email: "legal@administratupropiedad.com.ar",
  /** Bump with every substantive change, and tell users before it applies. */
  version: "1.1",
  effectiveDate: "25 de diciembre de 2026",
  effectiveIso: "2026-12-25",
} as const;
