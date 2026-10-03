-- Order No. is now unique per B. Date instead of globally.
DROP INDEX "Booking_orderNo_key";

-- CreateTable
CREATE TABLE "OrderSequence" (
    "bookingDate" TIMESTAMP(3) NOT NULL,
    "lastSeq" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "OrderSequence_pkey" PRIMARY KEY ("bookingDate")
);

-- CreateIndex
CREATE UNIQUE INDEX "Booking_bookingDate_orderNo_key" ON "Booking"("bookingDate", "orderNo");

-- Backfill: each existing B. Date's counter starts at its highest numeric Order No.
-- so new orders continue the sequence and never reuse an existing number.
INSERT INTO "OrderSequence" ("bookingDate", "lastSeq")
SELECT date_trunc('day', "bookingDate"), MAX(CAST("orderNo" AS INTEGER))
FROM "Booking"
WHERE "orderNo" ~ '^[0-9]+$'
GROUP BY date_trunc('day', "bookingDate");
