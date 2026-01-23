// src/jobs/dailySnapshot.job.ts
import { prisma } from "../db/prisma";

export async function runDailySnapshot(date: Date) {
  const positions = await getAllUserVaultPositions();

  for (const p of positions) {
    await prisma.dailySnapshot.upsert({
      where: {
        snapshotDate_vaultId_userAddress: {
          snapshotDate: date,
          vaultId: p.vaultId,
          userAddress: p.user,
        },
      },
      update: { aumUsd: p.aumUsd },
      create: {
        snapshotDate: date,
        vaultId: p.vaultId,
        userAddress: p.user,
        aumUsd: p.aumUsd,
      },
    });
  }
}

async function getAllUserVaultPositions() {
  // Placeholder function to simulate fetching user vault positions
  return [
    { vaultId: "0xVault1", user: "0xUser1", aumUsd: BigInt(150) },
    { vaultId: "0xVault2", user: "0xUser2", aumUsd: BigInt(300) },
  ];
}
