// src/services/intent.service.ts
import { prisma } from "../db/prisma";
import { DepositIntent } from "../types/intent";
export async function createDepositIntent(intent: DepositIntent) {
  return prisma.depositIntent.create({
    data: {
      vaultId: intent.vaultId,
      userAddress: intent.depositor,
      asset: intent.asset,
      amount: intent.amount,
      nonce: intent.nonce,
      status: "CREATED",
    },
  });
}
