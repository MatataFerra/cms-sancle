-- Two stays of the same property can't share a night. Ranges are half-open [check_in, check_out),
-- so a same-day turnover (one checks out, another checks in) is allowed. Enforced here too so
-- concurrent saves can't race past the application check.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_no_overlap"
  EXCLUDE USING gist ("property_id" WITH =, daterange("check_in", "check_out") WITH &&);
