-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING_APPROVAL', 'IN_PROGRESS', 'CONFIRMED', 'CANCELLED', 'WAITING_LIST');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "cancellationRemarks" VARCHAR(200),
ADD COLUMN     "issueDate" TIMESTAMP(3),
ADD COLUMN     "pnrNumber" TEXT,
ADD COLUMN     "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
ADD COLUMN     "ticketAmount" DECIMAL(10,2);

-- CreateIndex
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
