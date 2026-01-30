import pool from '../db/connection.js';
import { ethers } from 'ethers';
import { signDepositIntent, hashIntent } from '../services/eip712.js';
import config from '../config/index.js';

export async function createDepositIntent({ vaultId, grossAssets, userAddress, kolId, authKolId }) {
  if (!vaultId || !grossAssets || !userAddress) {
    return { error: 'Missing required fields', statusCode: 400 };
  }

  // Determine KOL (from auth or body)
  const finalKolId = authKolId || kolId;
  if (!finalKolId) {
    return { error: 'KOL ID required', statusCode: 400 };
  }

  const vaultResult = await pool.query('SELECT vault_address, chain_id FROM vaults WHERE id = $1', [vaultId]);
  if (vaultResult.rows.length === 0) {
    return { error: 'Vault not found', statusCode: 404 };
  }
  const vault = vaultResult.rows[0];

  const kolResult = await pool.query('SELECT wallet_address FROM kol_profiles WHERE id = $1', [finalKolId]);
  if (kolResult.rows.length === 0) {
    return { error: 'KOL not found', statusCode: 404 };
  }
  const kolAddress = kolResult.rows[0].wallet_address;

  const nonce = ethers.randomBytes(32);
  const deadline = Math.floor(Date.now() / 1000) + 3600;

  const intent = {
    user: userAddress.toLowerCase(),
    vault: vault.vault_address.toLowerCase(),
    kol: kolAddress.toLowerCase(),
    grossAssets: grossAssets.toString(),
    deadline: deadline.toString(),
    nonce: ethers.hexlify(nonce),
  };

  const signature = await signDepositIntent(intent, vault.chain_id, config.chain.routerAddress);
  const intentHash = hashIntent(intent, vault.chain_id, config.chain.routerAddress);

  const pageResult = await pool.query('SELECT id FROM kol_pages WHERE kol_id = $1 LIMIT 1', [finalKolId]);
  const kolPageId = pageResult.rows.length > 0 ? pageResult.rows[0].id : null;

  const vaultInfo = await pool.query('SELECT underlying_asset_address FROM vaults WHERE id = $1', [vaultId]);
  const assetAddress = vaultInfo.rows[0]?.underlying_asset_address;

  await pool.query(
    `INSERT INTO deposit_intents 
       (intent_id, kol_id, kol_page_id, vault_id, chain_id, user_address, gross_assets, asset_address, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'CREATED')`,
    [
      intentHash,
      finalKolId,
      kolPageId,
      vaultId,
      vault.chain_id,
      userAddress.toLowerCase(),
      grossAssets,
      assetAddress,
    ]
  );

  return { intentHash, intent, signature, deadline };
}

export async function attachTxToIntent({ intentHash, txHash }) {
  if (!txHash) {
    return { error: 'Transaction hash required', statusCode: 400 };
  }

  await pool.query(
    `UPDATE deposit_intents 
       SET tx_hash = $1, status = 'TX_SUBMITTED', updated_at = CURRENT_TIMESTAMP
       WHERE intent_id = $2`,
    [txHash, intentHash]
  );

  return { success: true };
}

export async function listDeposits({ kolId, vaultId, range, authKolId }) {
  const userKolId = authKolId;

  let query = `
      SELECT d.*, v.name as vault_name, kp.handle as kol_handle
      FROM deposits d
      JOIN vaults v ON d.vault_id = v.id
      JOIN kol_profiles kp ON d.kol_id = kp.id
      WHERE 1=1
    `;
  const params = [];
  let paramIndex = 1;

  const filterKolId = kolId || userKolId;
  if (filterKolId) {
    query += ` AND d.kol_id = $${paramIndex}`;
    params.push(filterKolId);
    paramIndex++;
  }

  if (vaultId) {
    query += ` AND d.vault_id = $${paramIndex}`;
    params.push(vaultId);
    paramIndex++;
  }

  if (range === '30d') {
    query += ` AND d.timestamp >= NOW() - INTERVAL '30 days'`;
  } else if (range === '7d') {
    query += ` AND d.timestamp >= NOW() - INTERVAL '7 days'`;
  }

  query += ' ORDER BY d.timestamp DESC LIMIT 100';

  const result = await pool.query(query, params);
  return result.rows;
}

