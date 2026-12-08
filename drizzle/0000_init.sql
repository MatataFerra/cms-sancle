CREATE TYPE "public"."booking_color" AS ENUM('sea', 'ocean', 'lifeguard', 'sand', 'plum', 'raspberry', 'olive', 'sky');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'deposit_pending', 'owner_use');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('id_card', 'contract', 'deposit_receipt', 'other');--> statement-breakpoint
CREATE TYPE "public"."expense_category" AS ENUM('damage', 'maintenance', 'cleaning', 'utilities', 'issue', 'other');--> statement-breakpoint
CREATE TYPE "public"."member_role" AS ENUM('owner', 'admin');--> statement-breakpoint
CREATE TABLE "booking" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"property_id" uuid NOT NULL,
	"code" text,
	"contact_id" uuid,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"guests" integer NOT NULL,
	"status" "booking_status" NOT NULL,
	"nightly_rate" integer DEFAULT 0 NOT NULL,
	"custom_total" integer,
	"deposit" integer DEFAULT 0 NOT NULL,
	"color" "booking_color" DEFAULT 'sea' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_dates" CHECK ("booking"."check_out" > "booking"."check_in"),
	CONSTRAINT "booking_guests" CHECK ("booking"."guests" between 1 and 8),
	CONSTRAINT "booking_owner_use_has_no_contact" CHECK (("booking"."status" = 'owner_use') = ("booking"."contact_id" is null)),
	CONSTRAINT "booking_amounts" CHECK ("booking"."nightly_rate" >= 0 and "booking"."deposit" >= 0 and coalesce("booking"."custom_total", 0) >= 0)
);
--> statement-breakpoint
CREATE TABLE "booking_document" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"booking_id" uuid NOT NULL,
	"type" "document_type" NOT NULL,
	"file_name" text NOT NULL,
	"size" integer NOT NULL,
	"storage_key" text NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"property_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"email" text,
	"city" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expense" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"property_id" uuid NOT NULL,
	"date" date NOT NULL,
	"category" "expense_category" NOT NULL,
	"description" text NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"charged_to_guest" boolean DEFAULT false NOT NULL,
	"pending" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expense_amount" CHECK ("expense"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "member" (
	"property_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "member_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_property_id_user_id_pk" PRIMARY KEY("property_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "property" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "property_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_document" ADD CONSTRAINT "booking_document_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_property_id_check_in_index" ON "booking" USING btree ("property_id","check_in");--> statement-breakpoint
CREATE UNIQUE INDEX "booking_property_code_unique" ON "booking" USING btree ("property_id","code");--> statement-breakpoint
CREATE INDEX "booking_document_booking_id_index" ON "booking_document" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contact_property_name_unique" ON "contact" USING btree ("property_id",lower("name"));--> statement-breakpoint
CREATE INDEX "expense_property_id_date_index" ON "expense" USING btree ("property_id","date");--> statement-breakpoint
CREATE INDEX "member_user_id_index" ON "member" USING btree ("user_id");