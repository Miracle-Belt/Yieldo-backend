import { stringify } from "csv-stringify/sync";
import { prisma } from "../db/prisma";

export type CsvRow = Record<string, string | number | null>;

export async function exportDailySnapshotsCsv(date: Date): Promise<string> {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const rows = await prisma.dailySnapshot.findMany({
    where: {
      snapshotDate: {
        gte: start,
        lt: end,
      },
    },

    select: {
      snapshotDate: true,
      vaultId: true,
      userAddress: true,
      aumUsd: true,
    },
    orderBy: {
      snapshotDate: "asc",
    },
  });

  const csvRows: CsvRow[] = rows.map((r) => ({
    snapshotAt: r.snapshotDate.toISOString(),
    vaultId: r.vaultId,
    userAddress: r.userAddress,
    aumUsd: r.aumUsd.toString(),
  }));

  return stringify(csvRows, { header: true });
}
