-- Add the explicit customer fulfillment mode without changing IN_STORE orders.
CREATE TYPE "fulfillment_type_enum" AS ENUM ('DELIVERY', 'TAKEAWAY');

ALTER TABLE "orders"
ADD COLUMN "fulfillment_type" "fulfillment_type_enum";

-- Sprint 12 only supported delivery for historical ONLINE orders.
UPDATE "orders"
SET "fulfillment_type" = 'DELIVERY'
WHERE "order_type" = 'ONLINE';

-- NOT VALID keeps legacy rows deployable when old data lacks an address, while
-- enforcing the invariant for every new or updated row. Validate this constraint
-- only after an explicit legacy-data audit and repair.
ALTER TABLE "orders"
ADD CONSTRAINT "orders_fulfillment_shape_check"
CHECK (
  (
    "order_type" = 'IN_STORE'
    AND "fulfillment_type" IS NULL
    AND "address_id" IS NULL
  )
  OR
  (
    "order_type" = 'ONLINE'
    AND "fulfillment_type" = 'DELIVERY'
    AND "address_id" IS NOT NULL
    AND "table_id" IS NULL
  )
  OR
  (
    "order_type" = 'ONLINE'
    AND "fulfillment_type" = 'TAKEAWAY'
    AND "address_id" IS NULL
    AND "table_id" IS NULL
  )
) NOT VALID;
