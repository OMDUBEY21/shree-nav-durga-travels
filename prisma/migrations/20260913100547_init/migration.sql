-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('M', 'F');

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "orderNo" TEXT NOT NULL,
    "bookingDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "advance" DECIMAL(10,2),
    "outTrainNoName" TEXT NOT NULL,
    "outDateOfJourney" TIMESTAMP(3) NOT NULL,
    "outClass" TEXT NOT NULL,
    "outBerths" INTEGER,
    "outStationFrom" TEXT NOT NULL,
    "outStationTo" TEXT NOT NULL,
    "outBoardingAt" TEXT,
    "outReservationUpto" TEXT,
    "hasReturn" BOOLEAN NOT NULL DEFAULT false,
    "retTrainNoName" TEXT,
    "retDateOfJourney" TIMESTAMP(3),
    "retClass" TEXT,
    "retStationFrom" TEXT,
    "retStationTo" TEXT,
    "retBoardingAt" TEXT,
    "applicantName" TEXT NOT NULL,
    "applicantAddress" TEXT NOT NULL,
    "applicantMobile" TEXT NOT NULL,
    "consentAgreed" BOOLEAN NOT NULL DEFAULT false,
    "consentName" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Passenger" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" "Gender" NOT NULL,
    "bookingId" TEXT NOT NULL,

    CONSTRAINT "Passenger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Booking_orderNo_key" ON "Booking"("orderNo");

-- CreateIndex
CREATE INDEX "Booking_applicantName_idx" ON "Booking"("applicantName");

-- CreateIndex
CREATE INDEX "Booking_applicantMobile_idx" ON "Booking"("applicantMobile");

-- CreateIndex
CREATE INDEX "Booking_outTrainNoName_idx" ON "Booking"("outTrainNoName");

-- CreateIndex
CREATE INDEX "Booking_submittedAt_idx" ON "Booking"("submittedAt");

-- CreateIndex
CREATE INDEX "Passenger_bookingId_idx" ON "Passenger"("bookingId");

-- AddForeignKey
ALTER TABLE "Passenger" ADD CONSTRAINT "Passenger_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
