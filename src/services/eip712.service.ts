// services/eip712.service.ts
import { Wallet, TypedDataEncoder } from "ethers";
import { DepositIntent } from "../types/intent";
import dotenv from "dotenv";
dotenv.config();

const wallet = new Wallet(process.env.INTENT_SIGNER_PK!);
const ROUTER_ADDRESS = "0xYourDepositRouter";
export function signDepositIntent(
  wallet: Wallet,
  intent: DepositIntent,
  chainId: number,
) {
  const domain = {
    name: "YieldoDepositIntent",
    version: "1",
    chainId,
    verifyingContract: ROUTER_ADDRESS,
  };

  const types = {
    DepositIntent: [
      { name: "user", type: "address" },
      { name: "vault", type: "address" },
      { name: "kol", type: "address" },
      { name: "grossAssets", type: "uint256" },
      { name: "nonce", type: "uint256" },
    ],
  };

  return wallet.signTypedData(domain, types, intent);
}
