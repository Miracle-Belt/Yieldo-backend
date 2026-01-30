import pool from '../db/connection.js';
import config from '../config/index.js';
import { queryAllVaults } from './lagoonSubgraph.js';

/**
 * Sync Lagoon vaults from subgraph or API
 * This job periodically updates vault metadata
 */
export async function syncLagoonVaults() {
  try {
    console.log('Syncing Lagoon vaults...');

    // Get Lagoon partner ID
    const partnerResult = await pool.query(
      "SELECT id FROM partners WHERE name = 'Lagoon' LIMIT 1"
    );

    if (partnerResult.rows.length === 0) {
      console.warn('⚠️  Lagoon partner not found. Please seed the database first (npm run seed).');
      return;
    }

    const lagoonPartnerId = partnerResult.rows[0].id;

    // Option 1: Query from Lagoon subgraph
    let vaults = [];
    if (config.lagoon.subgraphUrl && !config.lagoon.subgraphUrl.includes('YOUR')) {
      try {
        vaults = await queryAllVaults(config.chain.chainId);
      } catch (error) {
        // Check if it's the "endpoint removed" error
        if (error.message?.includes('endpoint has been removed') || error.message?.includes('removed')) {
          console.warn('⚠️  Lagoon subgraph endpoint deprecated. Using manual vault management.');
        } else {
          console.warn('⚠️  Error querying Lagoon subgraph:', error.message || error);
        }
        // Fallback to API if subgraph fails
        if (config.lagoon.apiUrl && !config.lagoon.apiUrl.includes('YOUR')) {
          try {
            vaults = await fetchLagoonVaultsFromAPI();
          } catch (apiError) {
            console.warn('⚠️  Lagoon API also failed:', apiError.message || apiError);
          }
        }
      }
    } else if (config.lagoon.apiUrl && !config.lagoon.apiUrl.includes('YOUR')) {
      // Option 2: Fetch from Lagoon API
      try {
        vaults = await fetchLagoonVaultsFromAPI();
      } catch (error) {
        console.warn('⚠️  Lagoon API error:', error.message || error);
      }
    } else {
      console.warn('⚠️  No Lagoon data source configured. Vaults must be added manually via seed or admin.');
      return;
    }

    let syncedCount = 0;
    let createdCount = 0;
    let updatedCount = 0;

    for (const vault of vaults) {
      try {
        // Check if vault exists
        const existingResult = await pool.query(
          'SELECT id FROM vaults WHERE vault_address = $1 AND chain_id = $2',
          [vault.address.toLowerCase(), config.chain.chainId]
        );

        const vaultData = {
          partner_id: lagoonPartnerId,
          chain_id: config.chain.chainId,
          vault_address: vault.address.toLowerCase(),
          name: vault.name || `Vault ${vault.address.slice(0, 8)}`,
          source: 'lagoon_config',
          last_synced_at: new Date(),
          raw_source_payload: vault,
        };

        if (existingResult.rows.length > 0) {
          // Update existing vault
          const vaultId = existingResult.rows[0].id;
          await pool.query(
            `UPDATE vaults 
             SET name = $1, last_synced_at = $2, raw_source_payload = $3, updated_at = CURRENT_TIMESTAMP
             WHERE id = $4`,
            [vaultData.name, vaultData.last_synced_at, JSON.stringify(vaultData.raw_source_payload), vaultId]
          );
          updatedCount++;
        } else {
          // Create new vault
          await pool.query(
            `INSERT INTO vaults 
             (partner_id, chain_id, vault_address, name, source, last_synced_at, raw_source_payload, visible)
             VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
            [
              vaultData.partner_id,
              vaultData.chain_id,
              vaultData.vault_address,
              vaultData.name,
              vaultData.source,
              vaultData.last_synced_at,
              JSON.stringify(vaultData.raw_source_payload),
            ]
          );
          createdCount++;
        }
        syncedCount++;
      } catch (error) {
        console.error(`Error syncing vault ${vault.address}:`, error);
      }
    }

    if (syncedCount > 0) {
      console.log(`✅ Synced ${syncedCount} vaults (${createdCount} created, ${updatedCount} updated)`);
    } else {
      console.log('ℹ️  No vaults synced (Lagoon data source not available or empty)');
    }
  } catch (error) {
    console.error('Error syncing Lagoon vaults:', error.message || error);
    // Don't throw - allow server to continue
  }
}

/**
 * Fetch vaults from Lagoon API (fallback)
 */
async function fetchLagoonVaultsFromAPI() {
  if (!config.lagoon.apiUrl || config.lagoon.apiUrl.includes('YOUR')) {
    return [];
  }

  try {
    const response = await fetch(`${config.lagoon.apiUrl}/vaults`, {
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      if (response.status === 404) {
        console.warn('⚠️  Lagoon API endpoint not found. Vaults must be added manually.');
      } else {
        throw new Error(`Lagoon API error: ${response.statusText}`);
      }
      return [];
    }

    const data = await response.json();
    return data.vaults || [];
  } catch (error) {
    if (error.name === 'AbortError') {
      console.warn('⚠️  Lagoon API request timeout');
    } else {
      console.warn('⚠️  Error fetching from Lagoon API:', error.message || error);
    }
    return [];
  }
}
