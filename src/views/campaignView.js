export function list(rows) {
  return {
    campaigns: rows.map((c) => ({
      id: c.id,
      name: c.name,
      status: c.status,
      payerType: c.payer_type,
      payerName: c.payer_name,
      startAt: c.start_at,
      endAt: c.end_at,
      vaultCount: parseInt(c.vault_count || 0),
      kolCount: parseInt(c.kol_count || 0),
      createdAt: c.created_at,
    })),
  };
}

export function success(payload = {}) {
  return { success: true, ...payload };
}

export function payouts(data) {
  return {
    campaignId: data.campaignId,
    ruleType: data.ruleType,
    payouts: data.rows.map((row) => ({
      kolId: row.kol_id,
      handle: row.handle,
      walletAddress: row.wallet_address,
      payoutUsd: parseFloat(row.payout_usd || 0),
      ...(data.ruleType === 'AUM_TIME_BPS' && { aumTimeUsdDays: parseFloat(row.total_aum_time_usd_days || 0) }),
      ...(data.ruleType === 'FLAT_USD' && { depositCount: parseInt(row.deposit_count || 0) }),
    })),
  };
}

