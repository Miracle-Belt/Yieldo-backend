import { prisma } from "./prisma";
import { DepositIntent } from "../types/intent";

export async function createDepositIntent(
  intent: DepositIntent,
  signature: string,
) {
  return prisma.depositIntent.create({
    data: {
      userAddress: intent.depositor,
      vaultId: intent.vaultId,
      asset: intent.asset,
      amount: intent.amount,
      nonce: intent.nonce,
      deadline: intent.deadline,
      signature,
    },
  });
}

export async function saveDepositIntent(
  intent: DepositIntent,
  signature: string,
) {
  return prisma.depositIntent.create({
    data: {
      userAddress: intent.depositor,
      vaultId: intent.vaultId,
      asset: intent.asset,
      amount: BigInt(intent.amount),
      nonce: intent.nonce.toString(),
      deadline: intent.deadline.toString(),
      signature,
    },
  });
}
// export async function getDepositIntentByNonce(
//   depositor: `0x${string}`,
//   nonce: bigint,
// ) {
//   return prisma.depositIntent.findUnique({
//     where: {
//       depositor_nonce: {
//         depositor,
//         nonce: nonce.toString(),
//       },
//     },
//   });
// }
// export async function getLatestNonce(depositor: `0x${string}`) {
//   const result = await prisma.depositIntent.findFirst({
//     where: { depositor },
//     orderBy: { nonce: "desc" },
//   });
//     return result ? BigInt(result.nonce) : BigInt(0);
// }
