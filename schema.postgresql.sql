-- ==========================================
-- DATABASE SCHEMA: POS & STORE MANAGEMENT
-- DIALECT: PostgreSQL (Compatible with Supabase / Postgres 10+)
-- TABLES COUNT: 21
-- ==========================================

-- Clean up existing tables
DROP TABLE IF EXISTS "reviews" CASCADE;
DROP TABLE IF EXISTS "stock_adjustments" CASCADE;
DROP TABLE IF EXISTS "stock_imports" CASCADE;
DROP TABLE IF EXISTS "product_ingredients" CASCADE;
DROP TABLE IF EXISTS "ingredients" CASCADE;
DROP TABLE IF EXISTS "cash_transactions" CASCADE;
DROP TABLE IF EXISTS "expense_categories" CASCADE;
DROP TABLE IF EXISTS "order_status_history" CASCADE;
DROP TABLE IF EXISTS "payment_accounts" CASCADE;
DROP TABLE IF EXISTS "payments" CASCADE;
DROP TABLE IF EXISTS "order_items" CASCADE;
DROP TABLE IF EXISTS "coupon_usages" CASCADE;
DROP TABLE IF EXISTS "orders" CASCADE;
DROP TABLE IF EXISTS "coupons" CASCADE;
DROP TABLE IF EXISTS "products" CASCADE;
DROP TABLE IF EXISTS "categories" CASCADE;
DROP TABLE IF EXISTS "tables" CASCADE;
DROP TABLE IF EXISTS "addresses" CASCADE;
DROP TABLE IF EXISTS "user_roles" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;
DROP TABLE IF EXISTS "roles" CASCADE;

-- Clean up existing types
DROP TYPE IF EXISTS review_rating_enum CASCADE;
DROP TYPE IF EXISTS user_status CASCADE;
DROP TYPE IF EXISTS product_status CASCADE;
DROP TYPE IF EXISTS coupon_discount_type CASCADE;
DROP TYPE IF EXISTS order_type_enum CASCADE;
DROP TYPE IF EXISTS fulfillment_type_enum CASCADE;
DROP TYPE IF EXISTS order_status_enum CASCADE;
DROP TYPE IF EXISTS payment_method_enum CASCADE;
DROP TYPE IF EXISTS payment_status_enum CASCADE;
DROP TYPE IF EXISTS transaction_type_enum CASCADE;
DROP TYPE IF EXISTS transaction_ref_type_enum CASCADE;
DROP TYPE IF EXISTS table_status_enum CASCADE;

-- Create Enum Types
CREATE TYPE review_rating_enum AS ENUM ('SATISFIED', 'NEUTRAL', 'UNSATISFIED');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE product_status AS ENUM ('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED');
CREATE TYPE coupon_discount_type AS ENUM ('PERCENTAGE', 'FIXED');
CREATE TYPE order_type_enum AS ENUM ('IN_STORE', 'ONLINE');
CREATE TYPE fulfillment_type_enum AS ENUM ('DELIVERY', 'TAKEAWAY');
CREATE TYPE order_status_enum AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'CANCELLED');
CREATE TYPE payment_method_enum AS ENUM ('CASH', 'MOMO', 'VNPAY', 'BANKING');
CREATE TYPE payment_status_enum AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE transaction_type_enum AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE transaction_ref_type_enum AS ENUM ('ORDER', 'EXPENSE', 'MANUAL');
CREATE TYPE table_status_enum AS ENUM ('AVAILABLE', 'OCCUPIED', 'RESERVED');

-- 1. roles
CREATE TABLE "roles" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(50) NOT NULL UNIQUE,
  "description" VARCHAR(255) NULL
);
COMMENT ON COLUMN "roles"."name" IS 'Vai trò: ADMIN, STAFF, USER';

-- 2. users
CREATE TABLE "users" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(100) NOT NULL UNIQUE,
  "password_hash" VARCHAR(255) NOT NULL,
  "phone" VARCHAR(20) NULL,
  "status" user_status NOT NULL DEFAULT 'ACTIVE',
  "deleted_at" TIMESTAMPTZ NULL DEFAULT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. user_roles
CREATE TABLE "user_roles" (
  "user_id" INT NOT NULL,
  "role_id" INT NOT NULL,
  PRIMARY KEY ("user_id", "role_id"),
  CONSTRAINT "fk_user_roles_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_user_roles_role" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE
);

-- 4. addresses
CREATE TABLE "addresses" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INT NOT NULL,
  "receiver_name" VARCHAR(100) NOT NULL,
  "receiver_phone" VARCHAR(20) NOT NULL,
  "province" VARCHAR(100) NOT NULL,
  "district" VARCHAR(100) NOT NULL,
  "ward" VARCHAR(100) NOT NULL,
  "address_detail" VARCHAR(255) NOT NULL,
  "is_default" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_addresses_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE
);

-- 5. tables
CREATE TABLE "tables" (
  "id" SERIAL PRIMARY KEY,
  "table_name" VARCHAR(50) NOT NULL UNIQUE,
  "zone" VARCHAR(50) NULL DEFAULT 'Khu vực chính',
  "capacity" INT NOT NULL DEFAULT 4,
  "status" table_status_enum NOT NULL DEFAULT 'AVAILABLE',
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. categories
CREATE TABLE "categories" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL UNIQUE,
  "description" TEXT NULL,
  "deleted_at" TIMESTAMPTZ NULL DEFAULT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. products
CREATE TABLE "products" (
  "id" SERIAL PRIMARY KEY,
  "category_id" INT NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "description" TEXT NULL,
  "price" DECIMAL(10, 2) NOT NULL,
  "status" product_status NOT NULL DEFAULT 'ACTIVE',
  "image_url" VARCHAR(255) NULL,
  "deleted_at" TIMESTAMPTZ NULL DEFAULT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_products_category" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE RESTRICT
);

-- 8. coupons
CREATE TABLE "coupons" (
  "id" SERIAL PRIMARY KEY,
  "code" VARCHAR(50) NOT NULL UNIQUE,
  "discount_type" coupon_discount_type NOT NULL,
  "discount_value" DECIMAL(10, 2) NOT NULL,
  "min_order_value" DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  "max_discount" DECIMAL(10, 2) NULL,
  "usage_limit" INT NOT NULL DEFAULT 0,
  "used_count" INT NOT NULL DEFAULT 0,
  "start_date" TIMESTAMPTZ NOT NULL,
  "end_date" TIMESTAMPTZ NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON COLUMN "coupons"."usage_limit" IS '0 nghĩa là không giới hạn';

-- 9. orders
CREATE TABLE "orders" (
  "id" SERIAL PRIMARY KEY,
  "order_code" VARCHAR(50) NOT NULL UNIQUE,
  "customer_id" INT NULL,
  "order_type" order_type_enum NOT NULL,
  "fulfillment_type" fulfillment_type_enum NULL,
  "status" order_status_enum NOT NULL DEFAULT 'PENDING',
  "subtotal" DECIMAL(10, 2) NOT NULL,
  "discount_amount" DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  "total" DECIMAL(10, 2) NOT NULL,
  "coupon_id" INT NULL,
  "staff_id" INT NULL,
  "table_id" INT NULL,
  "address_id" INT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_orders_customer" FOREIGN KEY ("customer_id") REFERENCES "users" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_orders_coupon" FOREIGN KEY ("coupon_id") REFERENCES "coupons" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_orders_staff" FOREIGN KEY ("staff_id") REFERENCES "users" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_orders_table" FOREIGN KEY ("table_id") REFERENCES "tables" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_orders_address" FOREIGN KEY ("address_id") REFERENCES "addresses" ("id") ON DELETE SET NULL,
  CONSTRAINT "orders_fulfillment_shape_check" CHECK (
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
  )
);

-- 10. coupon_usages
CREATE TABLE "coupon_usages" (
  "id" SERIAL PRIMARY KEY,
  "coupon_id" INT NOT NULL,
  "user_id" INT NOT NULL,
  "order_id" INT NOT NULL,
  "used_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_coupon_usages_coupon" FOREIGN KEY ("coupon_id") REFERENCES "coupons" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_coupon_usages_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_coupon_usages_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE,
  CONSTRAINT "uq_coupon_usages_customer" UNIQUE ("coupon_id", "user_id"),
  CONSTRAINT "uq_coupon_usages_order" UNIQUE ("order_id")
);

-- 11. order_items
CREATE TABLE "order_items" (
  "id" SERIAL PRIMARY KEY,
  "order_id" INT NOT NULL,
  "product_id" INT NOT NULL,
  "quantity" INT NOT NULL,
  "unit_price" DECIMAL(10, 2) NOT NULL,
  "notes" TEXT NULL,
  CONSTRAINT "fk_order_items_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_order_items_product" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE RESTRICT
);

-- 12. payments
CREATE TABLE "payments" (
  "id" SERIAL PRIMARY KEY,
  "order_id" INT NOT NULL,
  "payment_account_id" INT NULL,
  "method" payment_method_enum NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "status" payment_status_enum NOT NULL DEFAULT 'PENDING',
  "transaction_code" VARCHAR(100) NULL,
  "paid_at" TIMESTAMPTZ NULL DEFAULT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_payments_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE,
  CONSTRAINT "uq_payments_order" UNIQUE ("order_id")
);

-- 13. payment_accounts
CREATE TABLE "payment_accounts" (
  "id" SERIAL PRIMARY KEY,
  "type" payment_method_enum NOT NULL,
  "account_name" VARCHAR(100) NOT NULL,
  "account_number" VARCHAR(100) NULL,
  "bank_name" VARCHAR(100) NULL,
  "qr_image_url" VARCHAR(255) NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "payments"
  ADD CONSTRAINT "fk_payments_payment_account"
  FOREIGN KEY ("payment_account_id") REFERENCES "payment_accounts"("id") ON DELETE RESTRICT;

CREATE UNIQUE INDEX "uq_payment_accounts_active_qr_type"
  ON "payment_accounts" ("type")
  WHERE "is_active" = TRUE AND "type" IN ('BANKING', 'MOMO', 'VNPAY');

-- 14. order_status_history
CREATE TABLE "order_status_history" (
  "id" SERIAL PRIMARY KEY,
  "order_id" INT NOT NULL,
  "old_status" order_status_enum NULL,
  "new_status" order_status_enum NOT NULL,
  "updated_by" INT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_order_history_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_order_history_user" FOREIGN KEY ("updated_by") REFERENCES "users" ("id") ON DELETE SET NULL
);

-- 15. expense_categories
CREATE TABLE "expense_categories" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL UNIQUE,
  "description" VARCHAR(255) NULL
);

-- 16. cash_transactions
CREATE TABLE "cash_transactions" (
  "id" SERIAL PRIMARY KEY,
  "type" transaction_type_enum NOT NULL,
  "reference_type" transaction_ref_type_enum NOT NULL,
  "payment_method" payment_method_enum NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "description" TEXT NULL,
  "expense_category_id" INT NULL,
  "order_id" INT NULL,
  "created_by" INT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_cash_transactions_expense_cat" FOREIGN KEY ("expense_category_id") REFERENCES "expense_categories" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_cash_transactions_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE SET NULL,
  CONSTRAINT "fk_cash_transactions_user" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL,
  CONSTRAINT "uq_cash_order_effect" UNIQUE ("order_id", "type", "reference_type")
);

-- 17. ingredients
CREATE TABLE "ingredients" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "unit" VARCHAR(20) NOT NULL,
  "current_stock" DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  "min_stock" DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  "cost_per_unit" DECIMAL(10, 2) NULL,
  "deleted_at" TIMESTAMPTZ NULL DEFAULT NULL
);

-- 18. product_ingredients
CREATE TABLE "product_ingredients" (
  "product_id" INT NOT NULL,
  "ingredient_id" INT NOT NULL,
  PRIMARY KEY ("product_id", "ingredient_id"),
  "quantity_used" DECIMAL(10, 3) NOT NULL,
  CONSTRAINT "fk_recipe_product" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_recipe_ingredient" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients" ("id") ON DELETE CASCADE
);

-- 19. stock_imports
CREATE TABLE "stock_imports" (
  "id" SERIAL PRIMARY KEY,
  "ingredient_id" INT NOT NULL,
  "quantity" DECIMAL(10, 3) NOT NULL,
  "cost_per_unit" DECIMAL(10, 2) NOT NULL,
  "total_cost" DECIMAL(10, 2) NOT NULL,
  "supplier" VARCHAR(150) NULL,
  "imported_by" INT NULL,
  "imported_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_imports_ingredient" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_imports_user" FOREIGN KEY ("imported_by") REFERENCES "users" ("id") ON DELETE SET NULL
);

-- 20. stock_adjustments
CREATE TABLE "stock_adjustments" (
  "id" SERIAL PRIMARY KEY,
  "ingredient_id" INT NOT NULL,
  "delta" DECIMAL(10, 3) NOT NULL,
  "reason" VARCHAR(255) NULL,
  "adjusted_by" INT NULL,
  "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_adjustments_ingredient" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients" ("id") ON DELETE CASCADE,
  CONSTRAINT "fk_adjustments_user" FOREIGN KEY ("adjusted_by") REFERENCES "users" ("id") ON DELETE SET NULL
);

-- 21. reviews
CREATE TABLE "reviews" (
  "id" SERIAL PRIMARY KEY,
  "order_id" INT NOT NULL,
  "customer_id" INT NOT NULL,
  "rating" review_rating_enum NOT NULL,
  "comment" TEXT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "fk_reviews_order" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE RESTRICT,
  CONSTRAINT "fk_reviews_customer" FOREIGN KEY ("customer_id") REFERENCES "users" ("id") ON DELETE RESTRICT
);

-- INDEXES FOR PERFORMANCE OPTIMIZATION
CREATE UNIQUE INDEX "uq_reviews_order" ON "reviews" ("order_id");
CREATE INDEX "idx_reviews_rating_created_at" ON "reviews" ("rating", "created_at");
CREATE INDEX "idx_reviews_created_at" ON "reviews" ("created_at");
CREATE INDEX "idx_orders_order_code" ON "orders" ("order_code");
CREATE INDEX "idx_orders_created_at" ON "orders" ("created_at");
CREATE INDEX "idx_orders_customer_created_at" ON "orders" ("customer_id", "created_at");
CREATE INDEX "idx_orders_status_created_at" ON "orders" ("status", "created_at");
CREATE INDEX "idx_orders_type_status_created_at" ON "orders" ("order_type", "status", "created_at");
CREATE INDEX "idx_users_email" ON "users" ("email");
CREATE INDEX "idx_products_name" ON "products" ("name");
CREATE INDEX "idx_payments_order_status" ON "payments" ("order_id", "status");
CREATE INDEX "idx_payments_payment_account_id" ON "payments" ("payment_account_id");
CREATE INDEX "idx_cash_transactions_created_at" ON "cash_transactions" ("created_at");
