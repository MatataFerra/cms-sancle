-- Invitations sent together share a batch (one email, one link). Existing invitations become
-- batches of one whose id is their own, so links already sent (/invitacion/<id>) keep working.
ALTER TABLE "invitation" ADD COLUMN "batch_id" uuid;--> statement-breakpoint
UPDATE "invitation" SET "batch_id" = "id";--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "batch_id" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "invitation_batch_id_index" ON "invitation" USING btree ("batch_id");
