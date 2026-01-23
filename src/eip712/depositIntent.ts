// src/eip712/depositIntent.ts

export const EIP712_TYPES = {
  DepositIntent: [
    { name: "depositor", type: "address" },
    { name: "vault", type: "address" },
    { name: "asset", type: "address" },
    { name: "amount", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
} as const;

export interface DepositIntent {
  depositor: `0x${string}`;
  vault: `0x${string}`;
  asset: `0x${string}`;
  amount: bigint;
  nonce: bigint;
  deadline: bigint;
}

export function buildTypedData(
  intent: DepositIntent,
  chainId: number,
  verifyingContract: `0x${string}`,
) {
  return {
    domain: {
      name: "YieldoDepositIntent",
      version: "1",
      chainId,
      verifyingContract,
    },
    types: EIP712_TYPES,
    primaryType: "DepositIntent",
    message: intent,
  } as const;
}
