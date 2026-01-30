import pool from '../db/connection.js';

export async function getKolDashboard(kolId) {
  const depositStats = await pool.query(
    `SELECT 
        COUNT(*) as deposit_count,
        SUM(gross_assets::numeric / 1e6) as total_deposits_usd
      FROM deposits
      WHERE kol_id = $1 AND status = 'CONFIRMED'`,
    [kolId]
  );

  const aumStats = await pool.query(
    `SELECT 
        SUM(aum_usd) as total_aum_time_usd_days
      FROM daily_snapshots
      WHERE kol_id = $1 
      AND snapshot_date >= CURRENT_DATE - INTERVAL '30 days'`,
    [kolId]
  );

  const currentAum = await pool.query(
    `SELECT 
        SUM(aum_usd) as current_aum_usd
      FROM daily_snapshots
      WHERE kol_id = $1 
      AND snapshot_date = (SELECT MAX(snapshot_date) FROM daily_snapshots)`,
    [kolId]
  );

  const topVaults = await pool.query(
    `SELECT 
        v.name,
        COUNT(d.id) as deposit_count,
        SUM(d.gross_assets::numeric / 1e6) as total_deposits_usd
      FROM deposits d
      JOIN vaults v ON d.vault_id = v.id
      WHERE d.kol_id = $1 AND d.status = 'CONFIRMED'
      GROUP BY v.id, v.name
      ORDER BY total_deposits_usd DESC
      LIMIT 5`,
    [kolId]
  );

  return {
    deposits: depositStats.rows[0],
    aumStats: aumStats.rows[0],
    currentAum: currentAum.rows[0],
    topVaults: topVaults.rows,
  };
}

export async function getLagoonDashboard() {
  const totalAum = await pool.query(
    `SELECT 
        SUM(aum_usd) as total_aum_usd
      FROM daily_snapshots ds
      JOIN vaults v ON ds.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      WHERE p.name = 'Lagoon'
      AND snapshot_date = (SELECT MAX(snapshot_date) FROM daily_snapshots)`
  );

  const netNewDeposits = await pool.query(
    `SELECT 
        COUNT(*) as deposit_count,
        SUM(gross_assets::numeric / 1e6) as total_deposits_usd
      FROM deposits d
      JOIN vaults v ON d.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      WHERE p.name = 'Lagoon'
      AND d.status = 'CONFIRMED'
      AND d.timestamp >= NOW() - INTERVAL '30 days'`
  );

  const aumTrend = await pool.query(
    `SELECT 
        snapshot_date,
        SUM(aum_usd) as daily_aum_usd
      FROM daily_snapshots ds
      JOIN vaults v ON ds.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      WHERE p.name = 'Lagoon'
      AND snapshot_date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY snapshot_date
      ORDER BY snapshot_date ASC`
  );

  const topKols = await pool.query(
    `SELECT 
        kp.handle,
        kp.display_name,
        COUNT(d.id) as deposit_count,
        SUM(d.gross_assets::numeric / 1e6) as total_deposits_usd,
        SUM(ds.aum_usd) as total_aum_time_usd_days
      FROM kol_profiles kp
      LEFT JOIN deposits d ON d.kol_id = kp.id
      LEFT JOIN daily_snapshots ds ON ds.kol_id = kp.id
      JOIN vaults v ON d.vault_id = v.id OR ds.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      WHERE p.name = 'Lagoon'
      AND d.status = 'CONFIRMED'
      AND ds.snapshot_date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY kp.id, kp.handle, kp.display_name
      ORDER BY total_aum_time_usd_days DESC NULLS LAST
      LIMIT 10`
  );

  return {
    totalAum: totalAum.rows[0],
    netNewDeposits: netNewDeposits.rows[0],
    aumTrend: aumTrend.rows,
    topKols: topKols.rows,
  };
}

export async function getLagoonPayoutCsvRows({ month, campaignId }) {
  let query = `
      SELECT 
        kp.handle,
        kp.display_name,
        kp.wallet_address,
        v.name as vault_name,
        SUM(ds.aum_usd) as aum_time_usd_days,
        COUNT(DISTINCT d.id) as deposit_count,
        SUM(d.gross_assets::numeric / 1e6) as total_deposits_usd
      FROM daily_snapshots ds
      JOIN kol_profiles kp ON ds.kol_id = kp.id
      JOIN vaults v ON ds.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      LEFT JOIN deposits d ON d.kol_id = kp.id AND d.vault_id = v.id
      WHERE p.name = 'Lagoon'
    `;

  const params = [];
  let paramIndex = 1;

  if (month) {
    const monthStart = new Date(month + '-01');
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    query += ` AND ds.snapshot_date >= $${paramIndex} AND ds.snapshot_date <= $${paramIndex + 1}`;
    params.push(monthStart, monthEnd);
    paramIndex += 2;
  }

  if (campaignId) {
    query += ` AND EXISTS (
        SELECT 1 FROM campaign_vaults cv
        WHERE cv.vault_id = v.id AND cv.campaign_id = $${paramIndex}
      )`;
    params.push(campaignId);
    paramIndex++;
  }

  query += `
      GROUP BY kp.id, kp.handle, kp.display_name, kp.wallet_address, v.id, v.name
      ORDER BY kp.handle, v.name
    `;

  const result = await pool.query(query, params);
  return result.rows;
}

