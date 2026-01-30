import pool from '../db/connection.js';

export async function listVaults({ partner, chainId }) {
  let query = `
      SELECT 
        v.*,
        p.name as partner_name,
        CASE 
          WHEN EXISTS (
            SELECT 1 FROM campaign_vaults cv
            JOIN campaigns c ON cv.campaign_id = c.id
            WHERE cv.vault_id = v.id 
            AND c.status = 'ACTIVE'
            AND c.start_at <= NOW()
            AND c.end_at >= NOW()
          ) THEN true
          ELSE false
        END as is_incentivized
      FROM vaults v
      JOIN partners p ON v.partner_id = p.id
      WHERE v.visible = true AND v.deprecated = false
    `;

  const params = [];
  let paramIndex = 1;

  if (partner) {
    query += ` AND p.name = $${paramIndex}`;
    params.push(partner);
    paramIndex++;
  }

  if (chainId) {
    query += ` AND v.chain_id = $${paramIndex}`;
    params.push(parseInt(chainId));
    paramIndex++;
  }

  query += ' ORDER BY v.featured DESC, v.name ASC';

  const result = await pool.query(query, params);
  return result.rows;
}

export async function getVaultById(id) {
  const result = await pool.query(
    `SELECT 
        v.*,
        p.name as partner_name,
        CASE 
          WHEN EXISTS (
            SELECT 1 FROM campaign_vaults cv
            JOIN campaigns c ON cv.campaign_id = c.id
            WHERE cv.vault_id = v.id 
            AND c.status = 'ACTIVE'
            AND c.start_at <= NOW()
            AND c.end_at >= NOW()
          ) THEN true
          ELSE false
        END as is_incentivized
      FROM vaults v
      JOIN partners p ON v.partner_id = p.id
      WHERE v.id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

