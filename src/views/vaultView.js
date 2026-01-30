function mapVaultRow(vault) {
  return {
    id: vault.id,
    partner: vault.partner_name,
    chainId: vault.chain_id,
    address: vault.vault_address,
    name: vault.name,
    logoUrl: vault.logo_url,
    description: vault.description,
    underlyingAsset: {
      symbol: vault.underlying_asset_symbol,
      address: vault.underlying_asset_address,
      decimals: vault.underlying_asset_decimals,
    },
    settlementTime: vault.settlement_time_seconds,
    averageProcessingTime: vault.average_processing_time_seconds,
    tags: vault.tags || [],
    isIncentivized: vault.is_incentivized,
  };
}

export function list(vaultRows) {
  return {
    vaults: vaultRows.map(mapVaultRow),
  };
}

export function detail(vaultRow) {
  return mapVaultRow(vaultRow);
}

