import "server-only";

import { z } from "zod";

import { db } from "@/db/client";
import type { MemberRole } from "@/domain/permissions";

export type InvitationView = {
  id: string;
  email: string;
  role: MemberRole;
  propertyName: string;
  propertySlug: string;
  inviterName: string;
  expired: boolean;
};

/**
 * Public lookup for /invitacion/[id] and the sign-up page. The id is the secret that comes
 * in the email, so it's only resolved when it's a well-formed UUID.
 */
export async function findInvitation(id: string): Promise<InvitationView | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const row = await db.query.invitation.findFirst({
    where: (i, { eq }) => eq(i.id, id),
    with: { property: true, inviter: true },
  });
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    propertyName: row.property.name,
    propertySlug: row.property.slug,
    inviterName: row.inviter.name,
    expired: row.expiresAt.getTime() <= Date.now(),
  };
}
