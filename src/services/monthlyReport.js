import pool from '../db/connection.js';

/**
 * Generate monthly reports from daily snapshots
 */
export async function generateMonthlyReport(month) {
  try {
    console.log(`Generating monthly report for ${month}...`);

    // Parse month (YYYY-MM format)
    const monthStart = new Date(month + '-01');
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);

    // Get all daily snapshots for the month
    const snapshotsResult = await pool.query(
      `SELECT 
        snapshot_date,
        vault_id,
        kol_id,
        SUM(aum_usd) as daily_aum_usd
      FROM daily_snapshots
      WHERE snapshot_date >= $1 AND snapshot_date <= $2
      GROUP BY snapshot_date, vault_id, kol_id
      ORDER BY snapshot_date, vault_id, kol_id`,
      [monthStart, monthEnd]
    );

    // Get deposits for the month
    const depositsResult = await pool.query(
      `SELECT 
        vault_id,
        kol_id,
        COUNT(*) as deposit_count,
        SUM(gross_assets::numeric / 1e6) as total_deposits_usd
      FROM deposits
      WHERE timestamp >= $1 AND timestamp <= $2
      AND status = 'CONFIRMED'
      GROUP BY vault_id, kol_id`,
      [monthStart, monthEnd]
    );

    // Aggregate AUM-time by KOL and vault
    const aumTimeMap = new Map();
    for (const row of snapshotsResult.rows) {
      const key = `${row.kol_id || 'null'}-${row.vault_id}`;
      if (!aumTimeMap.has(key)) {
        aumTimeMap.set(key, {
          kolId: row.kol_id,
          vaultId: row.vault_id,
          totalAumTimeUsdDays: 0,
        });
      }
      const entry = aumTimeMap.get(key);
      entry.totalAumTimeUsdDays += parseFloat(row.daily_aum_usd || 0);
    }

    // Create deposit map
    const depositMap = new Map();
    for (const row of depositsResult.rows) {
      const key = `${row.kol_id}-${row.vault_id}`;
      depositMap.set(key, {
        depositCount: parseInt(row.deposit_count),
        totalDepositsUsd: parseFloat(row.total_deposits_usd || 0),
      });
    }

    // Upsert monthly reports
    for (const [key, aumData] of aumTimeMap.entries()) {
      const depositData = depositMap.get(key) || { depositCount: 0, totalDepositsUsd: 0 };

      await pool.query(
        `INSERT INTO monthly_reports 
         (month, kol_id, vault_id, total_deposits_count, total_deposits_usd, total_aum_time_usd_days)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (month, kol_id, vault_id) 
         DO UPDATE SET
           total_deposits_count = $4,
           total_deposits_usd = $5,
           total_aum_time_usd_days = $6`,
        [
          monthStart,
          aumData.kolId,
          aumData.vaultId,
          depositData.depositCount,
          depositData.totalDepositsUsd,
          aumData.totalAumTimeUsdDays,
        ]
      );
    }

    console.log(`✅ Monthly report generated for ${month}`);
  } catch (error) {
    console.error('Error generating monthly report:', error);
    throw error;
  }
}
