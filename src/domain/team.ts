import { z } from "zod";

import type { MemberRole } from "./permissions";
import { invitationInputSchema } from "./property";

/**
 * The owner's team: everyone with access to any property they manage, and invitations that
 * cover several properties at once (one email, one link, accepted once).
 */

/** More properties than anyone manages; bounds the work one invitation request can ask for. */
export const MAX_TEAM_PROPERTIES = 50;

export const teamInvitationInputSchema = invitationInputSchema.extend({
  propertyIds: z
    .array(z.uuid())
    .min(1, "Elegí al menos una propiedad.")
    .max(MAX_TEAM_PROPERTIES, "Elegí menos propiedades.")
    .transform((ids) => [...new Set(ids)]),
});
export type TeamInvitationInput = z.input<typeof teamInvitationInputSchema>;

/** "A", "A y B", "A, B y C" */
export function joinNames(names: readonly string[]): string {
  return new Intl.ListFormat("es-AR", { type: "conjunction" }).format(names);
}

export type InvitationRow = {
  id: string;
  batchId: string;
  propertyId: string;
  email: string;
  role: MemberRole;
  expiresAt: Date;
};

export type InvitationBatch = {
  batchId: string;
  email: string;
  role: MemberRole;
  propertyIds: string[];
  /** Latest expiry among its rows. */
  expiresAt: Date;
  expired: boolean;
};

/** Groups invitation rows by the email they were sent in, newest expiry first. */
export function groupInvitations(rows: readonly InvitationRow[], now: Date): InvitationBatch[] {
  const batches = new Map<string, InvitationBatch>();
  for (const row of rows) {
    const batch = batches.get(row.batchId);
    if (batch) {
      batch.propertyIds.push(row.propertyId);
      if (row.expiresAt > batch.expiresAt) batch.expiresAt = row.expiresAt;
    } else {
      batches.set(row.batchId, {
        batchId: row.batchId,
        email: row.email,
        role: row.role,
        propertyIds: [row.propertyId],
        expiresAt: row.expiresAt,
        expired: false,
      });
    }
  }
  return [...batches.values()]
    .map((b) => ({ ...b, expired: b.expiresAt.getTime() <= now.getTime() }))
    .sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime());
}
