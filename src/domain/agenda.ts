import type { MemberRole } from "./permissions";

/**
 * Who takes over a property's agenda when its holder `leaving` stops being a member: the
 * owner doing the removal, unless that's the person leaving (removing themselves), in which
 * case the first other owner. Null when no other owner is left.
 */
export function agendaHeir(
  members: readonly { userId: string; role: MemberRole }[],
  leaving: string,
  remover: string,
): string | null {
  const owners = members.filter((m) => m.role === "owner" && m.userId !== leaving);
  if (remover !== leaving && owners.some((m) => m.userId === remover)) return remover;
  return owners[0]?.userId ?? null;
}
