/*
  Warnings:

  - You are about to drop the `KOLProfile` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Deposit" DROP CONSTRAINT "Deposit_kolProfileId_fkey";

-- DropTable
DROP TABLE "KOLProfile";

-- CreateTable
CREATE TABLE "KolProfile" (
    "id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KolProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KolProfile_handle_key" ON "KolProfile"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "KolProfile_walletAddress_key" ON "KolProfile"("walletAddress");

-- CreateIndex
CREATE INDEX "KolProfile_walletAddress_idx" ON "KolProfile"("walletAddress");

-- AddForeignKey
ALTER TABLE "Deposit" ADD CONSTRAINT "Deposit_kolProfileId_fkey" FOREIGN KEY ("kolProfileId") REFERENCES "KolProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
