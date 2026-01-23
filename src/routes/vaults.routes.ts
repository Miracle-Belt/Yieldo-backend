import { Router } from "express";
import { prisma } from "../db/prisma";
import { verifyDepositIntent } from "../services/depositIntent.service";
import { DepositIntent } from "../eip712/depositIntent";

const router = Router();

/**
 * GET /v1/vaults
 * Public endpoint
 * Returns all visible vaults
 */
router.get("/", async (_req, res) => {
  try {
    const vaults = await prisma.vault.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json(vaults);
  } catch (err) {
    console.error("Fetch vaults error:", err);
    res.status(500).json({ error: "Failed to fetch vaults" });
  }
});

/**
 * GET /v1/vaults/:id
 * Public endpoint
 */
router.get("/:id", async (req, res) => {
  try {
    const vault = await prisma.vault.findUnique({
      where: { id: req.params.id },
    });

    if (!vault) {
      return res.status(404).json({ error: "Vault not found" });
    }

    res.json(vault);
  } catch (err) {
    console.error("Fetch vault error:", err);
    res.status(500).json({ error: "Failed to fetch vault" });
  }
});

router.post("/deposit-intent", async (req, res) => {
  const { intent, signature } = req.body as {
    intent: DepositIntent;
    signature: `0x${string}`;
  };

  const ok = await verifyDepositIntent(
    intent,
    signature,
    1,
    "0xYourDepositRouter",
  );

  if (!ok) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  res.json({ status: "accepted" });
});

export default router;
