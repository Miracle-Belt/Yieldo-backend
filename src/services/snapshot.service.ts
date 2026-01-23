import { prisma } from "../db/prisma";
// services/snapshot.service.ts
export async function runSnapshot(date: Date) {
  const positions = await getAllUserVaultShares();

  for (const p of positions) {
    const usd = await convertSharesToUsd(p);
    const usdBigInt = BigInt(usd);

    await prisma.dailySnapshot.upsert({
      where: {
        snapshotDate_vaultId_userAddress: {
          snapshotDate: date,
          vaultId: p.vault,
          userAddress: p.user,
        },
      },
      update: { aumUsd: usdBigInt },
      create: {
        snapshotDate: date,
        vaultId: p.vault,
        userAddress: p.user,
        aumUsd: usdBigInt,
      },
    });
  }
}
async function getAllUserVaultShares() {
  // Placeholder function to simulate fetching user vault shares
  return [
    { vault: "0xVault1", user: "0xUser1", shares: "100" },
    { vault: "0xVault2", user: "0xUser2", shares: "200" },
  ];
}
async function convertSharesToUsd(position: {
  vault: string;
  user: string;
  shares: string;
}) {
  // Placeholder function to simulate conversion logic
  return (parseFloat(position.shares) * 1.5).toString(); // Assume each share is worth $1.5
}
