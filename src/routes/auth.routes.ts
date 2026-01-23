import { Router } from "express";
import jwt from "jsonwebtoken";
import { verifySiwe } from "../auth/siwe";
import { prisma } from "../db/prisma";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const JWT_EXPIRES_IN = "7d";

/**
 * POST /v1/auth/siwe
 * Body:
 * {
 *   message: string,
 *   signature: string
 * }
 */
router.post("/siwe", async (req, res) => {
  try {
    const { message, signature } = req.body;

    if (!message || !signature) {
      return res
        .status(400)
        .json({ error: "Missing SIWE message or signature" });
    }

    const result = await verifySiwe(message, signature);

    if (!result.success) {
      return res.status(401).json({ error: "Invalid SIWE signature" });
    }

    const address = result.data.address.toLowerCase();

    // Ensure user exists (idempotent)
    const user = await prisma.kolProfile.upsert({
      where: { walletAddress: address },
      update: {},
      create: {
        walletAddress: address,
        handle: address.slice(0, 6), // placeholder, user can customize later
      },
    });

    const token = jwt.sign(
      {
        sub: user.id,
        address: user.walletAddress,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    );

    res.json({
      token,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        handle: user.handle,
      },
    });
  } catch (err) {
    console.error("SIWE auth error:", err);
    res.status(500).json({ error: "Authentication failed" });
  }
});

export default router;
