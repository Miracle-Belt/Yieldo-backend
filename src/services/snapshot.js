import { ethers } from 'ethers';
import pool from '../db/connection.js';
import config from '../config/index.js';
import { canRunIndexer } from '../utils/configValidator.js';

/**
 * Daily snapshot job - runs at 00:00 UTC
 * Computes AUM-time for each user-vault pair
 */
export async function runDailySnapshot() {
  // Skip if config is invalid
  if (!canRunIndexer()) {
    console.warn('⚠️  Skipping snapshot - RPC configuration incomplete');
    return;
  }

  try {
    if (!config.chain.rpcUrl || config.chain.rpcUrl.includes('YOUR_API_KEY')) {
      console.warn('⚠️  Skipping snapshot - RPC_URL not configured');
      return;
    }

    const snapshotDate = new Date();
    snapshotDate.setUTCHours(0, 0, 0, 0);
    const dateStr = snapshotDate.toISOString().split('T')[0];

    console.log(`Running daily snapshot for ${dateStr}...`);

    // Check if snapshot already exists
    const existingResult = await pool.query(
      'SELECT id FROM daily_snapshots WHERE snapshot_date = $1 LIMIT 1',
      [dateStr]
    );

    if (existingResult.rows.length > 0) {
      console.log(`Snapshot for ${dateStr} already exists, skipping...`);
      return;
    }

    const provider = new ethers.JsonRpcProvider(
      config.chain.rpcUrl,
      config.chain.chainId,
      { staticNetwork: true }
    );

    // Test connection
    try {
      await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 5000)),
      ]);
    } catch (error) {
      console.warn('⚠️  RPC connection failed, skipping snapshot');
      return;
    }

    // Get all active positions
    const positionsResult = await pool.query(
      `SELECT DISTINCT 
        up.vault_id,
        up.user_address,
        up.share_balance,
        v.vault_address,
        v.underlying_asset_address,
        v.underlying_asset_symbol,
        v.underlying_asset_decimals,
        d.kol_id
      FROM user_vault_positions up
      JOIN vaults v ON up.vault_id = v.id
      LEFT JOIN deposits d ON d.vault_id = up.vault_id 
        AND d.user_address = up.user_address 
        AND d.status = 'CONFIRMED'
      WHERE up.share_balance > 0
      AND v.deprecated = false`
    );

    let snapshotCount = 0;

    for (const position of positionsResult.rows) {
      try {
        const shareBalance = BigInt(position.share_balance);
        if (shareBalance === 0n) continue;

        // Get share price from vault contract
        const vaultContract = new ethers.Contract(
          position.vault_address,
          [
            'function convertToAssets(uint256 shares) view returns (uint256)',
            'function decimals() view returns (uint8)',
          ],
          provider
        );

        const oneShare = ethers.parseUnits('1', 18); // Assuming 18 decimals for shares
        const assetsPerShare = await vaultContract.convertToAssets(oneShare);
        const shareDecimals = await vaultContract.decimals();

        // Calculate total assets for this position
        const totalAssets = (shareBalance * assetsPerShare) / oneShare;

        // Get underlying asset price (simplified - use Chainlink or other oracle)
        // For MVP, assume USDC = $1
        let sharePriceUsd = 1.0;
        let aumUsd = 0;

        if (position.underlying_asset_symbol === 'USDC' || position.underlying_asset_symbol === 'USDT') {
          // Stablecoin = $1
          const assetDecimals = position.underlying_asset_decimals || 6;
          const assetsFormatted = Number(totalAssets) / Math.pow(10, assetDecimals);
          aumUsd = assetsFormatted;
          sharePriceUsd = Number(assetsPerShare) / Math.pow(10, assetDecimals);
        } else {
          // For non-stablecoins, would need price feed
          // Simplified: use a placeholder
          console.warn(`Price feed not implemented for ${position.underlying_asset_symbol}`);
          continue;
        }

        // Get KOL ID (from most recent deposit)
        const kolResult = await pool.query(
          `SELECT kol_id FROM deposits 
           WHERE vault_id = $1 AND user_address = $2 AND status = 'CONFIRMED'
           ORDER BY timestamp DESC LIMIT 1`,
          [position.vault_id, position.user_address]
        );

        const kolId = kolResult.rows.length > 0 ? kolResult.rows[0].kol_id : position.kol_id;

        // Insert snapshot
        await pool.query(
          `INSERT INTO daily_snapshots 
           (snapshot_date, vault_id, user_address, kol_id, share_balance, share_price_usd, aum_usd)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (snapshot_date, vault_id, user_address) DO UPDATE SET
             share_balance = $5,
             share_price_usd = $6,
             aum_usd = $7`,
          [
            dateStr,
            position.vault_id,
            position.user_address,
            kolId,
            shareBalance.toString(),
            sharePriceUsd,
            aumUsd,
          ]
        );

        snapshotCount++;
      } catch (error) {
        console.error(`Error snapshotting position ${position.vault_id}/${position.user_address}:`, error);
      }
    }

    console.log(`✅ Snapshot completed: ${snapshotCount} positions`);
  } catch (error) {
    if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
      console.warn('⚠️  RPC authentication failed during snapshot. Check RPC_URL in .env');
    } else {
      console.error('Error running daily snapshot:', error.message || error);
    }
    // Don't throw - allow other jobs to continue
  }
}
