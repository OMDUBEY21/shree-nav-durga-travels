-- CreateEnum
CREATE TYPE "FlightDrCr" AS ENUM ('DR', 'CR');

-- CreateTable
CREATE TABLE "FlightLookup" (
    "id" SERIAL NOT NULL,
    "category" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "FlightLookup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightOrder" (
    "id" SERIAL NOT NULL,
    "orderDate" DATE NOT NULL,
    "bookingDate" DATE NOT NULL,
    "airline" TEXT NOT NULL,
    "source" TEXT,
    "fromPlace" TEXT NOT NULL,
    "toPlace" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "travelDate" DATE NOT NULL,
    "flightNo" TEXT NOT NULL,
    "onwardFlightNo" TEXT,
    "fareType" TEXT NOT NULL,
    "adults" INTEGER NOT NULL DEFAULT 0,
    "child" INTEGER NOT NULL DEFAULT 0,
    "infant" INTEGER NOT NULL DEFAULT 0,
    "returnDate" DATE,
    "returnFlightNo" TEXT,
    "returnSource" TEXT,
    "returnFrom" TEXT,
    "returnTo" TEXT,
    "returnFareType" TEXT,
    "partyName" TEXT,
    "address" TEXT,
    "mobile" TEXT,
    "whatsapp" TEXT,
    "fare1" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "fare2" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "debitAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "creditAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "balanceAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "drCr" "FlightDrCr" NOT NULL,
    "advance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paymentType" TEXT,
    "paymentTo" TEXT,
    "paymentDate" DATE,
    "paidRs" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "billNo" TEXT,
    "dueClearedOn" DATE,
    "remarksJourney" TEXT,
    "remarksSource" TEXT,
    "remarksPayment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlightOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightPassenger" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "salutation" TEXT,
    "name" TEXT NOT NULL,
    "dob" DATE NOT NULL,
    "pnr" TEXT NOT NULL,
    "ticketNo" TEXT NOT NULL,
    "passportNo" TEXT,
    "passportIssueDate" DATE,
    "passportExpiryDate" DATE,
    "passportCountry" TEXT,
    "orderId" INTEGER NOT NULL,

    CONSTRAINT "FlightPassenger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightPaxRecord" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlightPaxRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightPaxMember" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "dob" DATE,
    "passportNo" TEXT,
    "recordId" INTEGER NOT NULL,

    CONSTRAINT "FlightPaxMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FlightLookup_category_value_key" ON "FlightLookup"("category", "value");

-- CreateIndex
CREATE INDEX "FlightOrder_airline_idx" ON "FlightOrder"("airline");

-- CreateIndex
CREATE INDEX "FlightOrder_bookingDate_idx" ON "FlightOrder"("bookingDate");

-- CreateIndex
CREATE INDEX "FlightOrder_travelDate_idx" ON "FlightOrder"("travelDate");

-- CreateIndex
CREATE INDEX "FlightOrder_sector_idx" ON "FlightOrder"("sector");

-- CreateIndex
CREATE INDEX "FlightPassenger_name_idx" ON "FlightPassenger"("name");

-- CreateIndex
CREATE INDEX "FlightPassenger_pnr_idx" ON "FlightPassenger"("pnr");

-- CreateIndex
CREATE INDEX "FlightPassenger_ticketNo_idx" ON "FlightPassenger"("ticketNo");

-- CreateIndex
CREATE UNIQUE INDEX "FlightPassenger_orderId_position_key" ON "FlightPassenger"("orderId", "position");

-- CreateIndex
CREATE INDEX "FlightPaxRecord_name_idx" ON "FlightPaxRecord"("name");

-- CreateIndex
CREATE UNIQUE INDEX "FlightPaxMember_recordId_position_key" ON "FlightPaxMember"("recordId", "position");

-- AddForeignKey
ALTER TABLE "FlightPassenger" ADD CONSTRAINT "FlightPassenger_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "FlightOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlightPaxMember" ADD CONSTRAINT "FlightPaxMember_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "FlightPaxRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Dropdown values from the Access value lists ("Select" placeholders are not values).
-- Safe to run again: existing rows are left untouched.
INSERT INTO "FlightLookup" ("category", "value", "sortOrder") VALUES
  ('SOURCE', 'TKTE', 1),
  ('SOURCE', 'TKT', 2),
  ('SOURCE', 'TKTGGT', 3),
  ('SOURCE', 'RICHA', 4),
  ('SOURCE', 'TKTA', 5),
  ('SOURCE', 'TKTG', 6),
  ('SOURCE', 'Offline', 7),
  ('SOURCE', 'Others', 8),
  ('FARE_TYPE', 'Saver', 1),
  ('FARE_TYPE', 'Tactical', 2),
  ('FARE_TYPE', 'Special', 3),
  ('FARE_TYPE', 'Corporate', 4),
  ('FARE_TYPE', 'Student', 5),
  ('FARE_TYPE', 'SME', 6),
  ('FARE_TYPE', 'Non Refundable', 7),
  ('SALUTATION', 'MR', 1),
  ('SALUTATION', 'MRS', 2),
  ('SALUTATION', 'MS', 3),
  ('SALUTATION', 'MISS', 4),
  ('SALUTATION', 'MSTR', 5),
  ('PAYMENT_TYPE', 'Online', 1),
  ('PAYMENT_TYPE', 'Cash', 2),
  ('PAYMENT_TYPE', 'Credit', 3),
  ('PAYMENT_TYPE', 'Others', 4)
ON CONFLICT ("category", "value") DO NOTHING;
