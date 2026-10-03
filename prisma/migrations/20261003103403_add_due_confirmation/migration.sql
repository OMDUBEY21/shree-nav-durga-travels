-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "dueConfirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "dueConfirmedAt" TIMESTAMP(3);
