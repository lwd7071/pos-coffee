-- Phase 5: fail loudly instead of silently discarding ambiguous legacy data.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "coupon_usages"
    GROUP BY "coupon_id", "user_id"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add uq_coupon_usages_customer: duplicate coupon/customer usages exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "coupon_usages"
    GROUP BY "order_id"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add uq_coupon_usages_order: duplicate coupon usages per order exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "payments"
    GROUP BY "order_id"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add uq_payments_order: multiple payments per order exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "cash_transactions"
    WHERE "order_id" IS NOT NULL
    GROUP BY "order_id", "type", "reference_type"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add uq_cash_order_effect: duplicate order cash effects exist';
  END IF;
END $$;

CREATE UNIQUE INDEX "uq_coupon_usages_customer"
  ON "coupon_usages"("coupon_id", "user_id");

CREATE UNIQUE INDEX "uq_coupon_usages_order"
  ON "coupon_usages"("order_id");

CREATE UNIQUE INDEX "uq_payments_order"
  ON "payments"("order_id");

CREATE INDEX "idx_payments_order_status"
  ON "payments"("order_id", "status");

CREATE UNIQUE INDEX "uq_cash_order_effect"
  ON "cash_transactions"("order_id", "type", "reference_type");

CREATE INDEX "idx_orders_customer_created_at"
  ON "orders"("customer_id", "created_at");

CREATE INDEX "idx_orders_status_created_at"
  ON "orders"("status", "created_at");

CREATE INDEX "idx_orders_type_status_created_at"
  ON "orders"("order_type", "status", "created_at");

-- MoMo implementation and routes were removed before Phase 5; no source writes
-- this audit table anymore. Dropping it also removes its Payment foreign key.
DROP TABLE IF EXISTS "payment_transactions";
