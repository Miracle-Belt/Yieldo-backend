// src/routes/deposits.routes.ts
import { Router } from "express";
import { createDepositIntent } from "../services/intent.service";

const router = Router();

router.post("/", async (req, res) => {
  const intent = await createDepositIntent(req.body);
  res.json(intent);
});

export default router;
