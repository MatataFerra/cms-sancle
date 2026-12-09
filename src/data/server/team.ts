import "server-only";

import { asc, eq, inArray } from "drizzle-orm";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { can, type MemberRole } from "@/domain/permissions";
import { groupInvitations } from "@/domain/team";

export type TeamView = {
  /** Properties the user may manage members of (owners), alphabetically. */
  properties: { id: string; name: string; slug: string }[];
  /** Everyone with access to any of them (the user first), and their role per property. */
  people: {
    userId: string;
    name: string;
    email: string;
    isYou: boolean;
    access: Record<string, MemberRole>;
    /** When they first joined one of these properties (ISO). */
    joinedAt: string;
  }[];
  invitations: {
    batchId: string;
    email: string;
    role: MemberRole;
    propertyIds: string[];
    expiresAt: string;
    expired: boolean;
    inviterName: string;
  }[];
};

/** The signed-in owner's team across their properties (spec: Equipo). */
export async function loadTeam(): Promise<TeamView> {
  const user = await getCurrentUser();
  const mine = await db
    .select({ property: schema.property, role: schema.member.role })
    .from(schema.property)
    .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
    .where(eq(schema.member.userId, user.id))
    .orderBy(asc(schema.property.name));
  const properties = mine
    .filter((m) => can(m.role, "member:manage"))
    .map(({ property }) => ({ id: property.id, name: property.name, slug: property.slug }));
  if (properties.length === 0) return { properties, people: [], invitations: [] };
  const ids = properties.map((p) => p.id);

  const [members, invitations] = await Promise.all([
    db
      .select({
        userId: schema.member.userId,
        propertyId: schema.member.propertyId,
        role: schema.member.role,
        joinedAt: schema.member.createdAt,
        name: schema.user.name,
        email: schema.user.email,
      })
      .from(schema.member)
      .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
      .where(inArray(schema.member.propertyId, ids)),
    db.query.invitation.findMany({
      where: (i) => inArray(i.propertyId, ids),
      with: { inviter: { columns: { name: true } } },
    }),
  ]);

  const people = new Map<string, TeamView["people"][number]>();
  for (const m of members) {
    const joinedAt = m.joinedAt.toISOString();
    const person = people.get(m.userId) ?? {
      userId: m.userId,
      name: m.name,
      email: m.email,
      isYou: m.userId === user.id,
      access: {},
      joinedAt,
    };
    person.access[m.propertyId] = m.role;
    if (joinedAt < person.joinedAt) person.joinedAt = joinedAt;
    people.set(m.userId, person);
  }

  // The batch id is the secret in the invitation link, which names every property of the batch.
  // Show a batch only to someone who manages all of them: a co-owner of one property mustn't
  // get a link that reveals the other owner's other properties.
  const batchIds = [...new Set(invitations.map((i) => i.batchId))];
  const batchRows =
    batchIds.length === 0
      ? []
      : await db.query.invitation.findMany({
          columns: { batchId: true, propertyId: true },
          where: (i) => inArray(i.batchId, batchIds),
        });
  const managed = new Set(ids);
  const foreign = new Set(
    batchRows.filter((r) => !managed.has(r.propertyId)).map((r) => r.batchId),
  );
  const visible = invitations.filter((i) => !foreign.has(i.batchId));

  return {
    properties,
    people: [...people.values()].sort(
      (a, b) => Number(b.isYou) - Number(a.isYou) || a.name.localeCompare(b.name, "es"),
    ),
    invitations: groupInvitations(visible, new Date()).map((b) => ({
      ...b,
      expiresAt: b.expiresAt.toISOString(),
      inviterName:
        visible.find((i) => i.batchId === b.batchId)?.inviter.name ?? "Alguien del equipo",
    })),
  };
}
