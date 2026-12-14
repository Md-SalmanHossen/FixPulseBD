-- This is an empty migration.
-- Business rules that Prisma schema cannot express directly.
-- Created with: npx prisma migrate dev --create-only --name business_rules

-- 1) Simple CHECK constraints
ALTER TABLE "reviews"   ADD CONSTRAINT "reviews_rating_range"         CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_cost_not_negative"  CHECK ("estimated_cost" >= 0);
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_duration_positive"  CHECK ("estimated_duration_days" > 0);
ALTER TABLE "invoices"  ADD CONSTRAINT "invoices_amount_not_negative" CHECK ("amount" >= 0);

-- 2) Database safety net for the main business rule:
--    a repair row can only be inserted when the linked diagnosis
--    belongs to the same booking AND the customer has APPROVED it.
CREATE OR REPLACE FUNCTION fp_require_approved_diagnosis()
RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "diagnoses" d
    WHERE d."id" = NEW."diagnosis_id"
      AND d."booking_id" = NEW."booking_id"
      AND d."status" = 'APPROVED'
  ) THEN
    RAISE EXCEPTION 'Repair cannot start before the customer approves the estimate'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "repairs_require_approved_diagnosis"
BEFORE INSERT ON "repairs"
FOR EACH ROW EXECUTE FUNCTION fp_require_approved_diagnosis();