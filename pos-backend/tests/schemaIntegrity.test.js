import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const schema = readFileSync(
  new URL('../prisma/schema.prisma', import.meta.url),
  'utf8'
);

const migration = readFileSync(
  new URL('../prisma/migrations/20260724105000_order_integrity_guards/migration.sql', import.meta.url),
  'utf8'
);

describe('Phase 5 persistence invariants', () => {
  it('declares uniqueness guards for Coupon usage and Order income', () => {
    expect(schema).toContain(
      '@@unique([couponId, userId], map: "uq_coupon_usages_customer")'
    );
    expect(schema).toContain(
      '@@unique([orderId], map: "uq_coupon_usages_order")'
    );
    expect(schema).toContain(
      '@@unique([orderId, type, referenceType], map: "uq_cash_order_effect")'
    );
    expect(schema).toContain(
      '@@unique([orderId], map: "uq_payments_order")'
    );
  });

  it('indexes customer and operational Order query shapes', () => {
    expect(schema).toContain(
      '@@index([customerId, createdAt], map: "idx_orders_customer_created_at")'
    );
    expect(schema).toContain(
      '@@index([status, createdAt], map: "idx_orders_status_created_at")'
    );
    expect(schema).toContain(
      '@@index([orderType, status, createdAt], map: "idx_orders_type_status_created_at")'
    );
  });

  it('removes the unused MoMo PaymentTransaction model and relation', () => {
    expect(schema).not.toContain('model PaymentTransaction');
    expect(schema).not.toContain('PaymentTransaction[]');
    expect(schema).not.toContain('payment_transactions');
  });

  it('ships preflight checks and the destructive cleanup in one migration', () => {
    expect(migration).toContain('RAISE EXCEPTION');
    expect(migration).toContain('CREATE UNIQUE INDEX "uq_cash_order_effect"');
    expect(migration).toContain('DROP TABLE IF EXISTS "payment_transactions"');
  });});
describe('Review persistence contract', () => {
  it('keeps aggregate AI output out of the Review model', () => {
    expect(schema).toContain('model Review {');
    expect(schema).toContain('rating       ReviewRating');
    expect(schema).toContain('@@index([rating, createdAt], map: "idx_reviews_rating_created_at")');
    expect(schema).not.toContain('aiSentiment');
    expect(schema).not.toContain('aiSummary');
    expect(schema).not.toContain('aiAnalyzedAt');
  });
});
