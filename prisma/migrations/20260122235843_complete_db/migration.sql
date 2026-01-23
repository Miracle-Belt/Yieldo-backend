/*
  Warnings:

  - The values [TX_SUBMITTED,CONFIRMED] on the enum `IntentStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `confirmedAt` on the `Deposit` table. All the data in the column will be lost.
  - You are about to drop the column `intentId` on the `Deposit` table. All the data in the column will be lost.
  - You are about to drop the column `netAssets` on the `Deposit` table. All the data in the column will be lost.
  - The `status` column on the `DepositIntent` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `KolProfile` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `amount` to the `Deposit` table without a default value. This is not possible if the table is not empty.
  - Added the required column `depositIntentId` to the `Deposit` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `DepositIntent` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `nonce` on the `DepositIntent` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "IntentStatus_new" AS ENUM ('CREATED', 'SIGNED', 'SUBMITTED', 'EXECUTED', 'FAILED');
ALTER TABLE "DepositIntent" ALTER COLUMN "status" TYPE "IntentStatus_new" USING ("status"::text::"IntentStatus_new");
ALTER TYPE "IntentStatus" RENAME TO "IntentStatus_old";
ALTER TYPE "IntentStatus_new" RENAME TO "IntentStatus";
DROP TYPE "public"."IntentStatus_old";
COMMIT;

-- AlterTable
ALTER TABLE "DailySnapshot" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Deposit" DROP COLUMN "confirmedAt",
DROP COLUMN "intentId",
DROP COLUMN "netAssets",
ADD COLUMN     "amount" BIGINT NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "depositIntentId" TEXT NOT NULL,
ADD COLUMN     "kolProfileId" TEXT;

-- AlterTable
ALTER TABLE "DepositIntent" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
DROP COLUMN "nonce",
ADD COLUMN     "nonce" BIGINT NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "IntentStatus" NOT NULL DEFAULT 'CREATED';

-- AlterTable
ALTER TABLE "Vault" ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT true;

-- DropTable
DROP TABLE "KolProfile";

-- CreateTable
CREATE TABLE "KOLProfile" (
    "id" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KOLProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KOLProfile_handle_key" ON "KOLProfile"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "KOLProfile_walletAddress_key" ON "KOLProfile"("walletAddress");

-- CreateIndex
CREATE INDEX "KOLProfile_walletAddress_idx" ON "KOLProfile"("walletAddress");

-- CreateIndex
CREATE INDEX "DailySnapshot_vaultId_idx" ON "DailySnapshot"("vaultId");

-- CreateIndex
CREATE INDEX "Deposit_vaultId_idx" ON "Deposit"("vaultId");

-- CreateIndex
CREATE INDEX "Deposit_userAddress_idx" ON "Deposit"("userAddress");

-- CreateIndex
CREATE INDEX "Vault_chainId_idx" ON "Vault"("chainId");

-- AddForeignKey
ALTER TABLE "DepositIntent" ADD CONSTRAINT "DepositIntent_vaultId_fkey" FOREIGN KEY ("vaultId") REFERENCES "Vault"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deposit" ADD CONSTRAINT "Deposit_vaultId_fkey" FOREIGN KEY ("vaultId") REFERENCES "Vault"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deposit" ADD CONSTRAINT "Deposit_depositIntentId_fkey" FOREIGN KEY ("depositIntentId") REFERENCES "DepositIntent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deposit" ADD CONSTRAINT "Deposit_kolProfileId_fkey" FOREIGN KEY ("kolProfileId") REFERENCES "KOLProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailySnapshot" ADD CONSTRAINT "DailySnapshot_vaultId_fkey" FOREIGN KEY ("vaultId") REFERENCES "Vault"("id") ON DELETE CASCADE ON UPDATE CASCADE;
