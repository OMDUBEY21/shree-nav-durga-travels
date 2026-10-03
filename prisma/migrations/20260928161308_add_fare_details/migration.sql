-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "farePerAdultPax" DECIMAL(10,2),
ADD COLUMN     "farePerChildPax" DECIMAL(10,2),
ADD COLUMN     "serviceChargePerPax" DECIMAL(10,2);
