/**
 * Deactivating an account can't leave a property without an owner while other people still
 * work on it: they'd have no one to manage members or see the money.
 */
export type OwnedProperty = { name: string; owners: number; members: number };

/** Properties that block deactivating: you're their only owner and someone else is a member. */
export function deactivationBlockers(owned: readonly OwnedProperty[]): string[] {
  return owned.filter((p) => p.owners <= 1 && p.members > 1).map((p) => p.name);
}

/** Same bounds better-auth applies on sign-up and reset. */
export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 128;
