import { Router } from "express";
import { createDepositIntent } from "../services/intent.service";
import { DepositIntent } from "../types/intent";

const router = Router();

router.post("/", async (req, res) => {
  const { vaultId, userAddress, asset, amount, nonce } = req.body;

  const intent = await createDepositIntent({
    vaultId,
    asset,
    amount: BigInt(amount),
    nonce,
    userAddress,
  } as DepositIntent);

  res.json(intent);
});

export default router;
