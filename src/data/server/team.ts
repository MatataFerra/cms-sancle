import "server-only";

import { and, asc, eq, inArray, ne } from "drizzle-orm";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { can, type MemberRole } from "@/domain/permissions";
import { groupInvitations } from "@/domain/team";

export type TeamView = {
  /** Properties the user may manage members of (owners), alphabetically. */
  properties: { id: string; name: string; slug: string }[];
  /** Everyone else with access to any of them, and their role per property. */
  people: { userId: string; name: string; email: string; access: Record<string, MemberRole> }[];
  invitations: {
    batchId: string;
    email: string;
    role: MemberRole;
    propertyIds: string[];
    expiresAt: string;
    expired: boolean;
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
        name: schema.user.name,
        email: schema.user.email,
      })
      .from(schema.member)
      .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
      .where(and(inArray(schema.member.propertyId, ids), ne(schema.member.userId, user.id))),
    db.query.invitation.findMany({ where: (i) => inArray(i.propertyId, ids) }),
  ]);

  const people = new Map<string, TeamView["people"][number]>();
  for (const m of members) {
    const person = people.get(m.userId) ?? {
      userId: m.userId,
      name: m.name,
      email: m.email,
      access: {},
    };
    person.access[m.propertyId] = m.role;
    people.set(m.userId, person);
  }

  return {
    properties,
    people: [...people.values()].sort((a, b) => a.name.localeCompare(b.name, "es")),
    invitations: groupInvitations(invitations, new Date()).map((b) => ({
      ...b,
      expiresAt: b.expiresAt.toISOString(),
    })),
  };
}
