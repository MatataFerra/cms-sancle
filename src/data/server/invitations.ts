import "server-only";

import { z } from "zod";

import { db } from "@/db/client";
import type { MemberRole } from "@/domain/permissions";
import { joinNames } from "@/domain/team";

export type InvitationView = {
  /** The batch id: the secret in the email link. */
  id: string;
  email: string;
  role: MemberRole;
  /** "Dúplex San Clemente y Casa Mar de Ajó" */
  propertyNames: string;
  propertyCount: number;
  inviterName: string;
  expired: boolean;
};

/**
 * Public lookup for /invitacion/[id] and the sign-up page. The id is the batch secret from the
 * email, so it's only resolved when it's a well-formed UUID. Expired rows are left out.
 */
export async function findInvitation(id: string): Promise<InvitationView | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const rows = await db.query.invitation.findMany({
    where: (i, { eq }) => eq(i.batchId, id),
    with: { property: { columns: { name: true } }, inviter: { columns: { name: true } } },
  });
  const first = rows[0];
  if (!first) return null;
  const live = rows.filter((r) => r.expiresAt.getTime() > Date.now());
  const shown = live.length > 0 ? live : rows;
  return {
    id,
    email: first.email,
    role: first.role,
    propertyNames: joinNames(
      shown.map((r) => r.property.name).sort((a, b) => a.localeCompare(b, "es")),
    ),
    propertyCount: shown.length,
    inviterName: first.inviter.name,
    expired: live.length === 0,
  };
}
