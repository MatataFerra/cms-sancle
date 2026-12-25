-- Agendas become rows of their own instead of a user id, so a property can have one that isn't
-- anybody's personal agenda. Existing agendas keep their id (their owner's user id).

CREATE TABLE "address_book" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "address_book_owner_id_unique" UNIQUE("owner_id")
);
--> statement-breakpoint
ALTER TABLE "address_book" ADD CONSTRAINT "address_book_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" DROP CONSTRAINT "contact_address_book_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "property" DROP CONSTRAINT "property_address_book_id_user_id_fk";--> statement-breakpoint

-- 1. One row per agenda in use.
INSERT INTO "address_book" ("id", "owner_id")
SELECT "address_book_id", "address_book_id" FROM "property"
UNION
SELECT "address_book_id", "address_book_id" FROM "contact";--> statement-breakpoint

-- 2. Repair: properties still using the agenda of someone who is no longer a member (left by
--    code older than 2026-12-10) get their own, with copies of their bookings' guests.
CREATE TEMP TABLE "agenda_split" AS
SELECT p."id" AS "property_id", uuidv7()::text AS "agenda_id"
FROM "property" p
WHERE NOT EXISTS (
  SELECT 1 FROM "member" m
  WHERE m."property_id" = p."id" AND m."user_id" = p."address_book_id"
);--> statement-breakpoint
INSERT INTO "address_book" ("id") SELECT "agenda_id" FROM "agenda_split";--> statement-breakpoint
CREATE TEMP TABLE "guest_copy" AS
SELECT g.*, uuidv7() AS "new_id"
FROM (
  SELECT DISTINCT s."property_id", s."agenda_id", b."contact_id" AS "old_id"
  FROM "agenda_split" s
  JOIN "booking" b ON b."property_id" = s."property_id"
  WHERE b."contact_id" IS NOT NULL
) g;--> statement-breakpoint
INSERT INTO "contact" ("id", "address_book_id", "name", "phone", "email", "city", "created_at")
SELECT g."new_id", g."agenda_id", c."name", c."phone", c."email", c."city", c."created_at"
FROM "guest_copy" g JOIN "contact" c ON c."id" = g."old_id";--> statement-breakpoint
UPDATE "booking" b SET "contact_id" = g."new_id"
FROM "guest_copy" g
WHERE b."property_id" = g."property_id" AND b."contact_id" = g."old_id";--> statement-breakpoint
UPDATE "property" p SET "address_book_id" = s."agenda_id"
FROM "agenda_split" s WHERE p."id" = s."property_id";--> statement-breakpoint
DROP TABLE "guest_copy";--> statement-breakpoint
DROP TABLE "agenda_split";--> statement-breakpoint

-- 3. Both links now point at the agenda.
ALTER TABLE "contact" ADD CONSTRAINT "contact_address_book_id_address_book_id_fk" FOREIGN KEY ("address_book_id") REFERENCES "public"."address_book"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_address_book_id_address_book_id_fk" FOREIGN KEY ("address_book_id") REFERENCES "public"."address_book"("id") ON DELETE restrict ON UPDATE no action;
