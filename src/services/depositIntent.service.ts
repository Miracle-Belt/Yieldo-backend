import { DepositIntent, buildTypedData } from "../eip712/depositIntent";
import { recoverTypedDataAddress } from "viem";

export async function verifyDepositIntent(
  intent: DepositIntent,
  signature: `0x${string}`,
  chainId: number,
  verifyingContract: `0x${string}`,
): Promise<boolean> {
  const signer = await recoverTypedDataAddress({
    ...buildTypedData(intent, chainId, verifyingContract),
    signature,
  });

  return signer.toLowerCase() === intent.depositor.toLowerCase();
}
