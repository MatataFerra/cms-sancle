"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";

import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { houseEventInputSchema } from "@/domain/model";

import type { Result } from "../repository";
import { authorize, ForbiddenError } from "./authorize";

/** Events of a property's days (see `houseEvent` in src/db/schema.ts). */

const uuid = z.uuid();

async function propertyOfEvent(eventId: string) {
  const row = await db.query.houseEvent.findFirst({
    columns: { propertyId: true },
    where: (e, { eq }) => eq(e.id, uuid.parse(eventId)),
  });
  if (!row) throw new ForbiddenError();
  return row.propertyId;
}

export async function saveEventAction(args: {
  propertyId: string;
  eventId?: string;
  input: unknown;
}): Promise<Result<void, string>> {
  const propertyId = uuid.parse(args.propertyId);
  const eventId = args.eventId === undefined ? undefined : uuid.parse(args.eventId);
  const { user } = await authorize(propertyId, eventId ? "event:update" : "event:create");
  const parsed = houseEventInputSchema.safeParse(args.input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisá los datos." };
  }
  if (eventId) {
    const updated = await db
      .update(schema.houseEvent)
      .set(parsed.data)
      // The role was checked on this property, so the event has to be one of its own.
      .where(and(eq(schema.houseEvent.id, eventId), eq(schema.houseEvent.propertyId, propertyId)))
      .returning({ id: schema.houseEvent.id });
    if (updated.length === 0) throw new ForbiddenError();
  } else {
    await db.insert(schema.houseEvent).values({ propertyId, ...parsed.data, createdBy: user.id });
  }
  refresh();
  return { ok: true, value: undefined };
}

export async function setEventDoneAction(eventId: string, done: unknown) {
  await authorize(await propertyOfEvent(eventId), "event:update");
  await db
    .update(schema.houseEvent)
    .set({ done: z.boolean().parse(done) })
    .where(eq(schema.houseEvent.id, eventId));
  refresh();
}

export async function deleteEventAction(eventId: string) {
  await authorize(await propertyOfEvent(eventId), "event:delete");
  await db.delete(schema.houseEvent).where(eq(schema.houseEvent.id, eventId));
  refresh();
}
