import { GraphQLClient } from 'graphql-request';
import config from '../config/index.js';

// Only create client if URL is configured
let client = null;
if (config.lagoon.subgraphUrl && !config.lagoon.subgraphUrl.includes('YOUR')) {
  try {
    client = new GraphQLClient(config.lagoon.subgraphUrl, {
      headers: {},
    });
  } catch (error) {
    console.warn('⚠️  Failed to initialize GraphQL client:', error.message);
  }
}

/**
 * Query Lagoon subgraph for vault events
 */
export async function queryVaultEvents(vaultAddress, fromBlock = 0, toBlock = 'latest') {
  if (!client) {
    throw new Error('GraphQL client not initialized - subgraph URL not configured');
  }

  const query = `
    query GetVaultEvents($vault: String!, $fromBlock: BigInt!, $toBlock: BigInt!) {
      deposits(
        where: { vault: $vault, blockNumber_gte: $fromBlock, blockNumber_lte: $toBlock }
        orderBy: blockNumber
        orderDirection: asc
      ) {
        id
        vault
        user
        assets
        shares
        blockNumber
        blockTimestamp
        transactionHash
      }
      withdrawals(
        where: { vault: $vault, blockNumber_gte: $fromBlock, blockNumber_lte: $toBlock }
        orderBy: blockNumber
        orderDirection: asc
      ) {
        id
        vault
        user
        assets
        shares
        blockNumber
        blockTimestamp
        transactionHash
      }
      depositRequests(
        where: { vault: $vault, blockNumber_gte: $fromBlock, blockNumber_lte: $toBlock }
        orderBy: blockNumber
        orderDirection: asc
      ) {
        id
        vault
        user
        assets
        blockNumber
        blockTimestamp
        transactionHash
      }
      withdrawRequests(
        where: { vault: $vault, blockNumber_gte: $fromBlock, blockNumber_lte: $toBlock }
        orderBy: blockNumber
        orderDirection: asc
      ) {
        id
        vault
        user
        shares
        blockNumber
        blockTimestamp
        transactionHash
      }
    }
  `;

  try {
    const data = await client.request(query, {
      vault: vaultAddress.toLowerCase(),
      fromBlock: fromBlock.toString(),
      toBlock: toBlock === 'latest' ? '999999999' : toBlock.toString(),
    });
    return data;
  } catch (error) {
    if (error.message?.includes('endpoint has been removed') || error.message?.includes('removed')) {
      throw new Error('Subgraph endpoint deprecated');
    }
    throw error;
  }
}

/**
 * Query all Lagoon vaults
 */
export async function queryAllVaults(chainId = 1) {
  if (!client) {
    throw new Error('GraphQL client not initialized - subgraph URL not configured');
  }

  const query = `
    query GetVaults($chainId: BigInt!) {
      vaults(
        where: { chainId: $chainId }
        orderBy: createdAt
        orderDirection: desc
      ) {
        id
        address
        name
        chainId
        asset
        totalAssets
        totalSupply
        createdAt
        createdAtBlock
      }
    }
  `;

  try {
    const data = await client.request(query, {
      chainId: chainId.toString(),
    });
    return data.vaults || [];
  } catch (error) {
    // Check for deprecated endpoint error
    if (error.message?.includes('endpoint has been removed') || error.message?.includes('removed')) {
      throw new Error('Subgraph endpoint deprecated');
    }
    throw error;
  }
}

/**
 * Query vault period summaries for share price history
 */
export async function queryVaultPeriodSummaries(vaultAddress, fromTimestamp = 0) {
  if (!client) {
    throw new Error('GraphQL client not initialized - subgraph URL not configured');
  }

  const query = `
    query GetPeriodSummaries($vault: String!, $fromTimestamp: BigInt!) {
      periodSummaries(
        where: { vault: $vault, periodStartTimestamp_gte: $fromTimestamp }
        orderBy: periodStartTimestamp
        orderDirection: asc
      ) {
        id
        vault
        periodStartTimestamp
        periodEndTimestamp
        totalAssets
        totalSupply
        sharePrice
      }
    }
  `;

  try {
    const data = await client.request(query, {
      vault: vaultAddress.toLowerCase(),
      fromTimestamp: fromTimestamp.toString(),
    });
    return data.periodSummaries || [];
  } catch (error) {
    if (error.message?.includes('endpoint has been removed') || error.message?.includes('removed')) {
      throw new Error('Subgraph endpoint deprecated');
    }
    throw error;
  }
}

/**
 * Query user position in vault
 */
export async function queryUserVaultPosition(vaultAddress, userAddress) {
  if (!client) {
    throw new Error('GraphQL client not initialized - subgraph URL not configured');
  }

  const query = `
    query GetUserPosition($vault: String!, $user: String!) {
      userPositions(
        where: { vault: $vault, user: $user }
        first: 1
      ) {
        id
        vault
        user
        shares
        lastUpdated
      }
    }
  `;

  try {
    const data = await client.request(query, {
      vault: vaultAddress.toLowerCase(),
      user: userAddress.toLowerCase(),
    });
    return data.userPositions?.[0] || null;
  } catch (error) {
    if (error.message?.includes('endpoint has been removed') || error.message?.includes('removed')) {
      throw new Error('Subgraph endpoint deprecated');
    }
    throw error;
  }
}
