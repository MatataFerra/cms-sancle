import "server-only";

import { can, type Action } from "@/domain/permissions";

import { getMembership } from "./queries";

export class ForbiddenError extends Error {
  constructor() {
    super("No tenés permiso para hacer esto en esta propiedad.");
  }
}

/** Throws unless the signed-in user's role on the property allows the action. */
export async function authorize(propertyId: string, action: Action) {
  const membership = await getMembership(propertyId);
  if (!membership || !can(membership.role, action)) throw new ForbiddenError();
  return membership;
}
