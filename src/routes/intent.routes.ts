import { Router } from "express";
import { createDepositIntent } from "../services/intent.service";

const router = Router();

router.post("/", async (req, res) => {
  const { vaultId, userAddress, asset, amount, nonce } = req.body;

  const intent = await createDepositIntent({
    vaultId,
    userAddress,
    asset,
    amount: BigInt(amount), // ✅ convert here
    nonce,
  });

  res.json(intent);
});

export default router;
