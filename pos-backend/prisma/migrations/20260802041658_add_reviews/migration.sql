-- CreateEnum
CREATE TYPE "review_rating_enum" AS ENUM ('SATISFIED', 'NEUTRAL', 'UNSATISFIED');

-- CreateTable
CREATE TABLE "reviews" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "rating" "review_rating_enum" NOT NULL,
    "comment" TEXT,
    "ai_sentiment" TEXT,
    "ai_summary" TEXT,
    "ai_analyzed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_reviews_order" ON "reviews"("order_id");

-- CreateIndex
CREATE INDEX "idx_reviews_rating_created_at" ON "reviews"("rating", "created_at");

-- CreateIndex
CREATE INDEX "idx_reviews_created_at" ON "reviews"("created_at");

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "fk_reviews_order" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "fk_reviews_customer" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
