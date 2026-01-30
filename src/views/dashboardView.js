export function kolDashboard(data) {
  return {
    deposits: {
      count: parseInt(data.deposits.deposit_count || 0),
      totalUsd: parseFloat(data.deposits.total_deposits_usd || 0),
      // Requirement: no fees in MVP
      feesEarnedUsd: 0,
    },
    aum: {
      currentUsd: parseFloat(data.currentAum.current_aum_usd || 0),
      timeUsdDays30d: parseFloat(data.aumStats.total_aum_time_usd_days || 0),
    },
    topVaults: data.topVaults.map((v) => ({
      name: v.name,
      depositCount: parseInt(v.deposit_count || 0),
      totalDepositsUsd: parseFloat(v.total_deposits_usd || 0),
    })),
  };
}

export function lagoonDashboard(data) {
  return {
    totalAumUsd: parseFloat(data.totalAum.total_aum_usd || 0),
    netNewDeposits: {
      count: parseInt(data.netNewDeposits.deposit_count || 0),
      totalUsd: parseFloat(data.netNewDeposits.total_deposits_usd || 0),
    },
    aumTrend: data.aumTrend.map((row) => ({
      date: row.snapshot_date,
      aumUsd: parseFloat(row.daily_aum_usd || 0),
    })),
    topKols: data.topKols.map((kol) => ({
      handle: kol.handle,
      displayName: kol.display_name,
      depositCount: parseInt(kol.deposit_count || 0),
      totalDepositsUsd: parseFloat(kol.total_deposits_usd || 0),
      totalAumTimeUsdDays: parseFloat(kol.total_aum_time_usd_days || 0),
    })),
  };
}

export function lagoonPayoutCsv({ rows, month }) {
  const csvHeader =
    'KOL Handle,Display Name,Wallet Address,Vault,AUM-Time (USD-days),Deposit Count,Total Deposits (USD)\n';

  const csvRows = rows
    .map(
      (row) =>
        `"${row.handle}","${row.display_name}","${row.wallet_address}","${row.vault_name}",${row.aum_time_usd_days || 0},${row.deposit_count || 0},${row.total_deposits_usd || 0}`
    )
    .join('\n');

  return {
    filename: `payouts_${month || 'all'}.csv`,
    body: csvHeader + csvRows,
  };
}

