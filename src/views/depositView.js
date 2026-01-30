export function intentCreated(data) {
  if (data?.error) return { error: data.error, ...(data.details ? { details: data.details } : {}) };
  return {
    intentHash: data.intentHash,
    intent: data.intent,
    signature: data.signature,
    deadline: data.deadline,
  };
}

export function success(payload = {}) {
  return { success: true, ...payload };
}

export function list(depositRows) {
  return {
    deposits: depositRows.map((d) => ({
      id: d.id,
      txHash: d.tx_hash,
      timestamp: d.timestamp,
      vaultName: d.vault_name,
      kolHandle: d.kol_handle,
      grossAssets: d.gross_assets?.toString?.() ?? String(d.gross_assets),
      netAssets: d.net_assets?.toString?.() ?? String(d.net_assets),
      // Requirement: no fees in MVP. Keep field for compatibility but always 0.
      feeAssets: '0',
      depositType: d.deposit_type,
      status: d.status,
    })),
  };
}

