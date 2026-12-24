ALTER TABLE "house_event" ADD COLUMN "expense_category" "expense_category";--> statement-breakpoint
ALTER TABLE "house_event" ADD COLUMN "estimated_amount" integer;--> statement-breakpoint
ALTER TABLE "house_event" ADD COLUMN "expense_id" uuid;--> statement-breakpoint
ALTER TABLE "house_event" ADD CONSTRAINT "house_event_expense_id_expense_id_fk" FOREIGN KEY ("expense_id") REFERENCES "public"."expense"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "house_event_expense_id_index" ON "house_event" USING btree ("expense_id");--> statement-breakpoint
ALTER TABLE "house_event" ADD CONSTRAINT "house_event_estimate" CHECK ("house_event"."estimated_amount" >= 0);