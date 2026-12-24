/** Roles per property (docs/DECISIONS.md). Shared by UI gating and server checks. */
export const MEMBER_ROLES = ["owner", "admin"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const ACTIONS = [
  "booking:view",
  "booking:create",
  "booking:update",
  "booking:delete",
  "contact:view",
  "contact:update",
  "document:view",
  "document:upload",
  "document:delete",
  "expense:view",
  "expense:create",
  "expense:update",
  "expense:delete",
  "event:create",
  "event:update",
  "event:delete",
  /** Monthly income, net and margin (summary cards, month result). */
  "finance:view",
  "member:manage",
  "property:update",
  "property:delete",
] as const;
export type Action = (typeof ACTIONS)[number];

const OWNER_ONLY: ReadonlySet<Action> = new Set<Action>([
  "booking:delete",
  "expense:delete",
  "event:delete",
  "finance:view",
  "member:manage",
  "property:update",
  "property:delete",
]);

export function can(role: MemberRole, action: Action): boolean {
  return role === "owner" || !OWNER_ONLY.has(action);
}
