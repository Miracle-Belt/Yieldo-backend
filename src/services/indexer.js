import { ethers } from 'ethers';
import pool from '../db/connection.js';
import config from '../config/index.js';
import { canRunIndexer } from '../utils/configValidator.js';

const ROUTER_ABI = [
  "event DepositRouted(bytes32 indexed depositId, bytes32 indexed intentHash, address indexed user, address vault, address asset, address kol, uint256 grossAssets, uint256 netAssets, uint256 feeAssets, bool isSync, uint256 lagoonOut)",
];

/**
 * Index deposit events from YieldoDepositRouter
 */
export async function indexDeposits() {
  // Skip if config is invalid
  if (!canRunIndexer()) {
    return; // Silently skip - config validation will log errors
  }

  try {
    // Validate RPC URL before creating provider
    if (!config.chain.rpcUrl || config.chain.rpcUrl.includes('YOUR_API_KEY')) {
      return; // Skip silently
    }

    if (!config.chain.routerAddress || config.chain.routerAddress === '0x0000000000000000000000000000000000000000') {
      return; // Skip silently
    }

    const provider = new ethers.JsonRpcProvider(
      config.chain.rpcUrl,
      config.chain.chainId,
      { staticNetwork: true } // Prevent auto-detection retries
    );

    // Test connection with timeout
    try {
      await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 5000)),
      ]);
    } catch (error) {
      console.warn('⚠️  RPC connection failed, skipping indexing:', error.message);
      return;
    }

    const router = new ethers.Contract(config.chain.routerAddress, ROUTER_ABI, provider);

    // Get last indexed block
    const lastBlockResult = await pool.query(
      'SELECT MAX(block_number) as last_block FROM deposits'
    );
    const startBlock = parseInt(process.env.START_BLOCK || '0');
    const lastBlock = lastBlockResult.rows[0].last_block || startBlock;
    const currentBlock = await provider.getBlockNumber();
    const toBlock = Math.min(lastBlock + 1000, currentBlock); // Batch in 1000 block chunks

    if (lastBlock >= currentBlock) {
      console.log('No new blocks to index');
      return;
    }

    console.log(`Indexing blocks ${lastBlock + 1} to ${toBlock}`);

    // Get DepositRouted events
    const filter = router.filters.DepositRouted();
    const events = await router.queryFilter(filter, lastBlock + 1, toBlock);

    for (const event of events) {
      const {
        depositId,
        intentHash,
        user,
        vault,
        asset,
        kol,
        grossAssets,
        netAssets,
        feeAssets,
        isSync,
        lagoonOut,
      } = event.args;

      const block = await provider.getBlock(event.blockNumber);
      const timestamp = new Date(block.timestamp * 1000);

      // Get vault ID from address
      const vaultResult = await pool.query(
        'SELECT id, chain_id FROM vaults WHERE vault_address = $1 AND chain_id = $2',
        [vault.toLowerCase(), config.chain.chainId]
      );

      if (vaultResult.rows.length === 0) {
        console.warn(`Vault not found: ${vault}`);
        continue;
      }

      const vaultId = vaultResult.rows[0].id;

      // Get KOL ID from address
      const kolResult = await pool.query(
        'SELECT id FROM kol_profiles WHERE wallet_address = $1',
        [kol.toLowerCase()]
      );

      if (kolResult.rows.length === 0) {
        console.warn(`KOL not found: ${kol}`);
        continue;
      }

      const kolId = kolResult.rows[0].id;

      // Get intent
      const intentResult = await pool.query(
        'SELECT id, vault_id FROM deposit_intents WHERE intent_id = $1',
        [intentHash]
      );

      // Update or create deposit
      if (intentResult.rows.length > 0) {
        // Update intent status
        await pool.query(
          `UPDATE deposit_intents 
           SET status = 'CONFIRMED', updated_at = CURRENT_TIMESTAMP
           WHERE intent_id = $1`,
          [intentHash]
        );
      }

      // Insert deposit
      await pool.query(
        `INSERT INTO deposits 
         (intent_id, tx_hash, block_number, timestamp, vault_id, user_address, kol_id, 
          gross_assets, net_assets, fee_assets, deposit_type, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'CONFIRMED')
         ON CONFLICT (tx_hash) DO NOTHING`,
        [
          intentHash,
          event.transactionHash,
          event.blockNumber,
          timestamp,
          vaultId,
          user.toLowerCase(),
          kolId,
          grossAssets.toString(),
          netAssets.toString(),
          feeAssets.toString(),
          isSync ? 'SYNC' : 'ASYNC_REQUEST',
        ]
      );

      console.log(`Indexed deposit: ${event.transactionHash}`);
    }

    console.log(`✅ Indexed ${events.length} deposits`);
  } catch (error) {
    // Don't throw - just log and continue
    if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
      console.warn('⚠️  RPC authentication failed. Check RPC_URL in .env');
    } else if (error.message?.includes('timeout') || error.code === 'SERVER_ERROR') {
      console.warn('⚠️  RPC connection issue, will retry on next cycle');
    } else {
      console.error('Error indexing deposits:', error.message || error);
    }
    // Don't throw - allow other jobs to continue
  }
}

/**
 * Index withdrawal events from Lagoon vaults
 */
export async function indexWithdrawals() {
  // Skip if config is invalid
  if (!canRunIndexer()) {
    return;
  }

  try {
    if (!config.chain.rpcUrl || config.chain.rpcUrl.includes('YOUR_API_KEY')) {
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
      return; // Skip silently
    }

    // Get all active vaults
    const vaultsResult = await pool.query(
      'SELECT id, vault_address, chain_id FROM vaults WHERE deprecated = false'
    );

    for (const vault of vaultsResult.rows) {
      // Get last indexed withdrawal block for this vault
      const lastBlockResult = await pool.query(
        'SELECT MAX(block_number) as last_block FROM withdrawals WHERE vault_id = $1',
        [vault.id]
      );
      const lastBlock = lastBlockResult.rows[0].last_block || 0;
      const currentBlock = await provider.getBlockNumber();
      const toBlock = Math.min(lastBlock + 1000, currentBlock);

      if (lastBlock >= currentBlock) {
        continue;
      }

      // Query vault contract for withdrawal events
      // This is simplified - adjust based on actual Lagoon vault ABI
      const vaultContract = new ethers.Contract(
        vault.vault_address,
        [
          "event Withdraw(address indexed sender, address indexed owner, uint256 assets, uint256 shares)",
        ],
        provider
      );

      const filter = vaultContract.filters.Withdraw();
      const events = await vaultContract.queryFilter(filter, lastBlock + 1, toBlock);

      for (const event of events) {
        const { sender, owner, assets, shares } = event.args;
        const block = await provider.getBlock(event.blockNumber);
        const timestamp = new Date(block.timestamp * 1000);

        // Try to find KOL attribution from deposits
        const depositResult = await pool.query(
          `SELECT kol_id FROM deposits 
           WHERE vault_id = $1 AND user_address = $2 AND status = 'CONFIRMED'
           ORDER BY timestamp DESC LIMIT 1`,
          [vault.id, owner.toLowerCase()]
        );

        const kolId = depositResult.rows.length > 0 ? depositResult.rows[0].kol_id : null;

        // Insert withdrawal
        await pool.query(
          `INSERT INTO withdrawals 
           (tx_hash, block_number, timestamp, vault_id, user_address, kol_id, shares, assets, withdrawal_type, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'CONFIRMED')
           ON CONFLICT (tx_hash) DO NOTHING`,
          [
            event.transactionHash,
            event.blockNumber,
            timestamp,
            vault.id,
            owner.toLowerCase(),
            kolId,
            shares.toString(),
            assets.toString(),
            'SYNC', // Could be ASYNC_REQUEST or ASYNC_SETTLED based on event
          ]
        );

        console.log(`Indexed withdrawal: ${event.transactionHash}`);
      }
    }

    console.log('✅ Indexed withdrawals');
  } catch (error) {
    if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
      console.warn('⚠️  RPC authentication failed. Check RPC_URL in .env');
    } else {
      console.error('Error indexing withdrawals:', error.message || error);
    }
    // Don't throw
  }
}

/**
 * Update user vault positions from chain state
 */
export async function updatePositions() {
  // Skip if config is invalid
  if (!canRunIndexer()) {
    return;
  }

  try {
    if (!config.chain.rpcUrl || config.chain.rpcUrl.includes('YOUR_API_KEY')) {
      return;
    }

    const provider = new ethers.JsonRpcProvider(
      config.chain.rpcUrl,
      config.chain.chainId,
      { staticNetwork: true }
    );

    // Test connection
    let currentBlock;
    try {
      currentBlock = await Promise.race([
        provider.getBlockNumber(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 5000)),
      ]);
    } catch (error) {
      return; // Skip silently
    }

    // Get all active vaults
    const vaultsResult = await pool.query(
      'SELECT id, vault_address, chain_id FROM vaults WHERE deprecated = false'
    );

    for (const vault of vaultsResult.rows) {
      // Get all users with deposits in this vault
      const usersResult = await pool.query(
        `SELECT DISTINCT user_address 
         FROM deposits 
         WHERE vault_id = $1 AND status = 'CONFIRMED'`,
        [vault.id]
      );

      for (const userRow of usersResult.rows) {
        try {
          // Query vault contract for user's share balance
          const vaultContract = new ethers.Contract(
            vault.vault_address,
            ['function balanceOf(address) view returns (uint256)'],
            provider
          );

          const shareBalance = await vaultContract.balanceOf(userRow.user_address);

          // Update position
          await pool.query(
            `INSERT INTO user_vault_positions (vault_id, user_address, share_balance, last_updated_block)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (vault_id, user_address) 
             DO UPDATE SET 
               share_balance = $3,
               last_updated_block = $4,
               updated_at = CURRENT_TIMESTAMP`,
            [vault.id, userRow.user_address, shareBalance.toString(), currentBlock]
          );
        } catch (error) {
          console.error(`Error updating position for user ${userRow.user_address} in vault ${vault.id}:`, error);
        }
      }
    }

    console.log('✅ Updated user positions');
  } catch (error) {
    if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
      console.warn('⚠️  RPC authentication failed. Check RPC_URL in .env');
    } else {
      console.error('Error updating positions:', error.message || error);
    }
    // Don't throw
  }
}
