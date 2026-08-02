import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sqlSnapshot = readFileSync(
  new URL('../../schema.postgresql.sql', import.meta.url),
  'utf8'
);

describe('schema.postgresql.sql snapshot integrity', () => {
  it('contains the orders_fulfillment_shape_check constraint matching migration', () => {
    expect(sqlSnapshot).toContain('CONSTRAINT "orders_fulfillment_shape_check" CHECK');
    expect(sqlSnapshot).toContain('"order_type" = \'IN_STORE\'');
    expect(sqlSnapshot).toContain('"fulfillment_type" = \'DELIVERY\'');
    expect(sqlSnapshot).toContain('"fulfillment_type" = \'TAKEAWAY\'');
  });

  it('contains payment_accounts table definition', () => {
    expect(sqlSnapshot).toContain('CREATE TABLE "payment_accounts"');
    expect(sqlSnapshot).toContain('"qr_image_url" VARCHAR(255) NULL');
  });

  it('binds Payments to immutable static QR accounts and guards one active account per QR type', () => {
    expect(sqlSnapshot).toContain('"payment_account_id" INT NULL');
    expect(sqlSnapshot).toContain('CONSTRAINT "fk_payments_payment_account"');
    expect(sqlSnapshot).toContain('CREATE UNIQUE INDEX "uq_payment_accounts_active_qr_type"');
    expect(sqlSnapshot).toContain(`WHERE "is_active" = TRUE AND "type" IN ('BANKING', 'MOMO', 'VNPAY')`);
  });

  it('declares all required enum types including fulfillment_type_enum', () => {
    expect(sqlSnapshot).toContain('CREATE TYPE fulfillment_type_enum AS ENUM (\'DELIVERY\', \'TAKEAWAY\');');
    expect(sqlSnapshot).toContain('table_status_enum AS ENUM (\'AVAILABLE\', \'OCCUPIED\', \'RESERVED\');');
  });

  it('declares unique constraints on coupon_usages, payments and cash_transactions', () => {
    expect(sqlSnapshot).toContain('CONSTRAINT "uq_coupon_usages_customer" UNIQUE ("coupon_id", "user_id")');
    expect(sqlSnapshot).toContain('CONSTRAINT "uq_coupon_usages_order" UNIQUE ("order_id")');
    expect(sqlSnapshot).toContain('CONSTRAINT "uq_payments_order" UNIQUE ("order_id")');
    expect(sqlSnapshot).toContain('CONSTRAINT "uq_cash_order_effect" UNIQUE ("order_id", "type", "reference_type")');
  });
});
describe('Review snapshot contract', () => {
  it('contains the Review table, enum and admin filter indexes without per-review AI columns', () => {
    const reviewTable = sqlSnapshot.slice(
      sqlSnapshot.indexOf('CREATE TABLE "reviews"'),
      sqlSnapshot.indexOf('-- 22.', sqlSnapshot.indexOf('CREATE TABLE "reviews"'))
    );

    expect(sqlSnapshot).toContain("CREATE TYPE review_rating_enum AS ENUM ('SATISFIED', 'NEUTRAL', 'UNSATISFIED');");
    expect(reviewTable).toContain('CREATE TABLE "reviews"');
    expect(reviewTable).toContain('CONSTRAINT "fk_reviews_order"');
    expect(reviewTable).toContain('CONSTRAINT "fk_reviews_customer"');
    expect(sqlSnapshot).toContain('CREATE UNIQUE INDEX "uq_reviews_order"');
    expect(sqlSnapshot).toContain('CREATE INDEX "idx_reviews_rating_created_at"');
    expect(sqlSnapshot).toContain('CREATE INDEX "idx_reviews_created_at"');
    expect(reviewTable).not.toContain('"ai_sentiment"');
    expect(reviewTable).not.toContain('"ai_summary"');
    expect(reviewTable).not.toContain('"ai_analyzed_at"');
  });
});
