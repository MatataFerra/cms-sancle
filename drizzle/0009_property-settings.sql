CREATE TYPE "public"."currency" AS ENUM('ARS', 'USD');--> statement-breakpoint
ALTER TABLE "booking" DROP CONSTRAINT "booking_guests";--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "currency" "currency" DEFAULT 'ARS' NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "check_in_time" text DEFAULT '15:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "check_out_time" text DEFAULT '10:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "max_guests" integer DEFAULT 8 NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "suggested_nightly_rate" integer;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_guests" CHECK ("booking"."guests" between 1 and 30);--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_times" CHECK ("property"."check_in_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and "property"."check_out_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_max_guests" CHECK ("property"."max_guests" between 1 and 30);--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_suggested_rate" CHECK ("property"."suggested_nightly_rate" is null or "property"."suggested_nightly_rate" >= 0);