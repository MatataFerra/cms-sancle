-- Contacts move from each property to the owner's agenda ("address book"), shared by all the
-- properties of that agenda. Each existing property joins the agenda of its first owner, and
-- guests with the same name inside one agenda are merged into the oldest contact.

-- 1. Every property gets the agenda of its first owner (admins only as a fallback).
ALTER TABLE "property" ADD COLUMN "address_book_id" text;--> statement-breakpoint
UPDATE "property" p SET "address_book_id" = (
  SELECT m."user_id" FROM "member" m
  WHERE m."property_id" = p."id"
  ORDER BY (m."role" = 'owner') DESC, m."created_at", m."user_id"
  LIMIT 1
);--> statement-breakpoint
-- A property nobody belongs to is unreachable from the app; drop it rather than guess an owner.
DELETE FROM "property" WHERE "address_book_id" IS NULL;--> statement-breakpoint
ALTER TABLE "property" ALTER COLUMN "address_book_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_address_book_id_user_id_fk" FOREIGN KEY ("address_book_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "property_address_book_id_index" ON "property" USING btree ("address_book_id");--> statement-breakpoint

-- 2. Contacts take their property's agenda.
ALTER TABLE "contact" ADD COLUMN "address_book_id" text;--> statement-breakpoint
UPDATE "contact" c SET "address_book_id" = p."address_book_id"
FROM "property" p WHERE p."id" = c."property_id";--> statement-breakpoint

-- 3. Merge same-name guests within an agenda: keep the oldest, fill its blanks with the most
--    recent known phone/email/city, point bookings at it, delete the rest.
CREATE TEMP TABLE "contact_merge" AS
SELECT "id", first_value("id") OVER (
  PARTITION BY "address_book_id", lower("name") ORDER BY "created_at", "id"
) AS "keep_id"
FROM "contact";--> statement-breakpoint
UPDATE "contact" k SET
  "phone" = coalesce(f."phone", k."phone"),
  "email" = coalesce(f."email", k."email"),
  "city" = coalesce(f."city", k."city")
FROM (
  SELECT m."keep_id",
    (array_agg(c."phone" ORDER BY c."created_at" DESC) FILTER (WHERE c."phone" IS NOT NULL))[1] AS "phone",
    (array_agg(c."email" ORDER BY c."created_at" DESC) FILTER (WHERE c."email" IS NOT NULL))[1] AS "email",
    (array_agg(c."city" ORDER BY c."created_at" DESC) FILTER (WHERE c."city" IS NOT NULL))[1] AS "city"
  FROM "contact_merge" m JOIN "contact" c ON c."id" = m."id"
  WHERE EXISTS (SELECT 1 FROM "contact_merge" d WHERE d."keep_id" = m."keep_id" AND d."id" <> d."keep_id")
  GROUP BY m."keep_id"
) f
WHERE k."id" = f."keep_id";--> statement-breakpoint
UPDATE "booking" b SET "contact_id" = m."keep_id"
FROM "contact_merge" m
WHERE b."contact_id" = m."id" AND m."id" <> m."keep_id";--> statement-breakpoint
DELETE FROM "contact" c USING "contact_merge" m
WHERE c."id" = m."id" AND m."id" <> m."keep_id";--> statement-breakpoint
DROP TABLE "contact_merge";--> statement-breakpoint

-- 4. Swap the property link for the agenda link.
DROP INDEX "contact_property_name_unique";--> statement-breakpoint
ALTER TABLE "contact" DROP CONSTRAINT "contact_property_id_property_id_fk";--> statement-breakpoint
ALTER TABLE "contact" DROP COLUMN "property_id";--> statement-breakpoint
ALTER TABLE "contact" ALTER COLUMN "address_book_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_address_book_id_user_id_fk" FOREIGN KEY ("address_book_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "contact_address_book_name_unique" ON "contact" USING btree ("address_book_id",lower("name"));
