// src/indexer/processor.ts
import { prisma } from "../db/prisma";

export async function processDepositEvent(evt: {
  txHash: string;
  vault: string;
  user: string;
  assets: string;
}) {
  await prisma.deposit.create({
    data: {
      txHash: evt.id,
      vaultId: evt.vault,
      userAddress: evt.user,
      netAssets: evt.assets,
      blockNumber: evt.block,
      confirmedAt: new Date(),
    },
  });
}
// indexer/processor.ts
export async function processDeposit(evt) {
  await prisma.deposit.create({
    data: {
      txHash: evt.id,
      vaultId: evt.vault,
      userAddress: evt.user,
      netAssets: evt.assets,
      blockNumber: evt.block,
      confirmedAt: new Date(),
    },
  });
}
