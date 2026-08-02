-- Bind every new static-QR Payment to the exact receiving account selected at Order intake.
ALTER TABLE "payments" ADD COLUMN "payment_account_id" INTEGER;

-- Existing Payments remain unbound. Resolve duplicate active QR accounts deterministically.
WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (
    PARTITION BY "type"
    ORDER BY "updated_at" DESC, "id" DESC
  ) AS position
  FROM "payment_accounts"
  WHERE "is_active" = TRUE
    AND "type" IN ('BANKING', 'MOMO', 'VNPAY')
)
UPDATE "payment_accounts" AS account
SET "is_active" = FALSE
FROM ranked
WHERE account."id" = ranked."id"
  AND ranked.position > 1;

CREATE UNIQUE INDEX "uq_payment_accounts_active_qr_type"
  ON "payment_accounts"("type")
  WHERE "is_active" = TRUE AND "type" IN ('BANKING', 'MOMO', 'VNPAY');

CREATE INDEX "idx_payments_payment_account_id"
  ON "payments"("payment_account_id");

ALTER TABLE "payments"
  ADD CONSTRAINT "fk_payments_payment_account"
  FOREIGN KEY ("payment_account_id") REFERENCES "payment_accounts"("id")
  ON DELETE RESTRICT ON UPDATE NO ACTION;
