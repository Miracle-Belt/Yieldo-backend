-- CreateEnum
CREATE TYPE "IntentStatus" AS ENUM ('CREATED', 'TX_SUBMITTED', 'CONFIRMED', 'FAILED');

-- CreateTable
CREATE TABLE "KolProfile" (
    "id" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KolProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vault" (
    "id" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "partner" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "decimals" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vault_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailySnapshot" (
    "id" TEXT NOT NULL,
    "snapshotDate" TIMESTAMP(3) NOT NULL,
    "vaultId" TEXT NOT NULL,
    "userAddress" TEXT NOT NULL,
    "aumUsd" BIGINT NOT NULL,

    CONSTRAINT "DailySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepositIntent" (
    "id" TEXT NOT NULL,
    "vaultId" TEXT NOT NULL,
    "userAddress" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepositIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deposit" (
    "id" TEXT NOT NULL,
    "intentId" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "vaultId" TEXT NOT NULL,
    "userAddress" TEXT NOT NULL,
    "netAssets" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Deposit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KolProfile_walletAddress_key" ON "KolProfile"("walletAddress");

-- CreateIndex
CREATE UNIQUE INDEX "KolProfile_handle_key" ON "KolProfile"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "Vault_address_key" ON "Vault"("address");

-- CreateIndex
CREATE UNIQUE INDEX "DailySnapshot_snapshotDate_vaultId_userAddress_key" ON "DailySnapshot"("snapshotDate", "vaultId", "userAddress");

-- CreateIndex
CREATE INDEX "DepositIntent_vaultId_idx" ON "DepositIntent"("vaultId");

-- CreateIndex
CREATE INDEX "DepositIntent_userAddress_idx" ON "DepositIntent"("userAddress");

-- CreateIndex
CREATE UNIQUE INDEX "Deposit_txHash_key" ON "Deposit"("txHash");
