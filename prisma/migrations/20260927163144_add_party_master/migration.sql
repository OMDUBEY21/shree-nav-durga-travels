-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "partyName" TEXT,
ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "PartyMaster" (
    "id" TEXT NOT NULL,
    "partyName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartyMaster_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartyMaster_partyName_key" ON "PartyMaster"("partyName");

-- Seed initial party master data
INSERT INTO "PartyMaster" ("id", "partyName", "createdAt", "updatedAt")
VALUES
  ('partymaster_manish_jha', 'Manish Jha', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('partymaster_kisun_jha', 'Kisun Jha', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("partyName") DO NOTHING;
