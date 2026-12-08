-- Backfill existing rows from the file extension, then require the column.
ALTER TABLE "booking_document" ADD COLUMN "content_type" text;--> statement-breakpoint
UPDATE "booking_document" SET "content_type" = CASE
  WHEN lower("file_name") LIKE '%.pdf' THEN 'application/pdf'
  WHEN lower("file_name") LIKE '%.png' THEN 'image/png'
  ELSE 'image/jpeg'
END;--> statement-breakpoint
ALTER TABLE "booking_document" ALTER COLUMN "content_type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_document" ADD CONSTRAINT "booking_document_content_type" CHECK ("booking_document"."content_type" in ('application/pdf', 'image/jpeg', 'image/png'));
