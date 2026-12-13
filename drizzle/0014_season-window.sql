ALTER TABLE "property" ADD COLUMN "season_start_month" integer DEFAULT 11 NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "season_end_month" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_season" CHECK ("property"."season_start_month" between 1 and 12 and "property"."season_end_month" between 1 and 12);