import pool from '../db/connection.js';

export async function listCampaigns({ status }) {
  let query = `
      SELECT 
        c.*,
        COUNT(DISTINCT cv.vault_id) as vault_count,
        COUNT(DISTINCT ck.kol_id) as kol_count
      FROM campaigns c
      LEFT JOIN campaign_vaults cv ON cv.campaign_id = c.id
      LEFT JOIN campaign_kols ck ON ck.campaign_id = c.id
      WHERE 1=1
    `;
  const params = [];
  let paramIndex = 1;

  if (status) {
    query += ` AND c.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  query += ' GROUP BY c.id ORDER BY c.created_at DESC';
  const result = await pool.query(query, params);
  return result.rows;
}

export async function createCampaign({ name, payerType, payerName, startAt, endAt, vaultIds, kolIds, rules }) {
  if (!name || !payerType || !payerName || !startAt || !endAt) {
    return { error: 'Missing required fields', statusCode: 400 };
  }

  const campaignResult = await pool.query(
    `INSERT INTO campaigns (name, status, payer_type, payer_name, start_at, end_at)
       VALUES ($1, 'DRAFT', $2, $3, $4, $5)
       RETURNING id`,
    [name, payerType, payerName, new Date(startAt), new Date(endAt)]
  );

  const campaignId = campaignResult.rows[0].id;

  if (Array.isArray(vaultIds) && vaultIds.length > 0) {
    for (const vaultId of vaultIds) {
      await pool.query(
        'INSERT INTO campaign_vaults (campaign_id, vault_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [campaignId, vaultId]
      );
    }
  }

  if (Array.isArray(kolIds) && kolIds.length > 0) {
    for (const kolId of kolIds) {
      await pool.query(
        'INSERT INTO campaign_kols (campaign_id, kol_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [campaignId, kolId]
      );
    }
  }

  if (rules && Array.isArray(rules)) {
    for (const rule of rules) {
      await pool.query(
        `INSERT INTO campaign_rules 
           (campaign_id, reward_type, reward_bps, flat_usd_amount, min_deposit_usd, min_hold_days)
           VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          campaignId,
          rule.rewardType,
          rule.rewardBps || null,
          rule.flatUsdAmount || null,
          rule.minDepositUsd || null,
          rule.minHoldDays || null,
        ]
      );
    }
  }

  return { success: true, campaignId };
}

export async function updateCampaignStatus({ id, status }) {
  if (!['DRAFT', 'ACTIVE', 'ENDED'].includes(status)) {
    return { error: 'Invalid status', statusCode: 400 };
  }

  await pool.query('UPDATE campaigns SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [status, id]);
  return { success: true };
}

export async function getCampaignPayouts({ id, month }) {
  const rulesResult = await pool.query('SELECT * FROM campaign_rules WHERE campaign_id = $1', [id]);
  if (rulesResult.rows.length === 0) {
    return { error: 'Campaign rules not found', statusCode: 404 };
  }
  const rule = rulesResult.rows[0];

  let payoutQuery = '';
  if (rule.reward_type === 'AUM_TIME_BPS') {
    payoutQuery = `
        SELECT 
          kp.id as kol_id,
          kp.handle,
          kp.wallet_address,
          SUM(ds.aum_usd) as total_aum_time_usd_days,
          (SUM(ds.aum_usd) * $1 / 10000) as payout_usd
        FROM daily_snapshots ds
        JOIN kol_profiles kp ON ds.kol_id = kp.id
        JOIN campaign_vaults cv ON cv.vault_id = ds.vault_id
        JOIN campaigns c ON cv.campaign_id = c.id
        WHERE c.id = $2
        AND ds.snapshot_date >= c.start_at::date
        AND ds.snapshot_date <= c.end_at::date
        ${month ? 'AND ds.snapshot_date >= $3 AND ds.snapshot_date <= $4' : ''}
        GROUP BY kp.id, kp.handle, kp.wallet_address
        ORDER BY payout_usd DESC
      `;
  } else if (rule.reward_type === 'FLAT_USD') {
    payoutQuery = `
        SELECT 
          kp.id as kol_id,
          kp.handle,
          kp.wallet_address,
          COUNT(d.id) as deposit_count,
          (COUNT(d.id) * $1) as payout_usd
        FROM deposits d
        JOIN kol_profiles kp ON d.kol_id = kp.id
        JOIN campaign_vaults cv ON cv.vault_id = d.vault_id
        JOIN campaigns c ON cv.campaign_id = c.id
        WHERE c.id = $2
        AND d.timestamp >= c.start_at
        AND d.timestamp <= c.end_at
        ${month ? 'AND d.timestamp >= $3 AND d.timestamp <= $4' : ''}
        GROUP BY kp.id, kp.handle, kp.wallet_address
        ORDER BY payout_usd DESC
      `;
  }

  const params = [rule.reward_bps || rule.flat_usd_amount, id];
  if (month) {
    const monthStart = new Date(month + '-01');
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    params.push(monthStart, monthEnd);
  }

  const result = await pool.query(payoutQuery, params);
  return { campaignId: id, ruleType: rule.reward_type, rows: result.rows };
}

