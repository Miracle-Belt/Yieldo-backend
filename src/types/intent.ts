export interface DepositIntent {
  depositor: string; // wallet address
  vaultId: string; // vault address
  asset: string; // USDC address
  amount: bigint; // string to avoid JS number issues
  nonce: string; // unique per depositor
  deadline: number; // unix timestamp
}
